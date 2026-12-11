import requests
from django.shortcuts import get_object_or_404
from datetime import date as date_cls
from datetime import time

from django.conf import settings
from django.contrib.auth import authenticate
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking, Payment, Service, Stylist
from .mpesa import normalize_phone, stk_push, stk_query
from .serializers import (BookingSerializer, RegisterSerializer,
                          ServiceSerializer, StylistSerializer)

OPEN_HOUR = 9    # first slot at 09:00
CLOSE_HOUR = 18  # last slot at 17:00


def user_data(user, token):
    return {
        "token": token.key,
        "username": user.username,
        "name": user.get_full_name() or user.username,
        "is_staff": user.is_staff,
    }


class IsStaffOrReadOnly(permissions.BasePermission):
    """Anyone can view. Only staff can add, edit or delete."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)


class ServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceSerializer
    permission_classes = [IsStaffOrReadOnly]

    def get_queryset(self):
        qs = Service.objects.all()
        if not self.request.user.is_staff:
            qs = qs.filter(is_active=True)
        return qs


class StylistViewSet(viewsets.ModelViewSet):
    serializer_class = StylistSerializer
    permission_classes = [IsStaffOrReadOnly]

    def get_queryset(self):
        qs = Stylist.objects.all()
        if not self.request.user.is_staff:
            qs = qs.filter(is_active=True)
        return qs


class BookingViewSet(mixins.CreateModelMixin, mixins.ListModelMixin,
                     mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Booking.objects.select_related("service", "stylist", "customer").order_by("-date", "-time")
        if self.request.user.is_staff:
            return qs                              # staff see everything
        return qs.filter(customer=self.request.user)  # customers see their own

    def perform_create(self, serializer):
        serializer.save(customer=self.request.user)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        booking = self.get_object()
        if booking.status in ("completed", "cancelled"):
            return Response({"detail": "This booking cannot be cancelled."},
                            status=status.HTTP_400_BAD_REQUEST)
        booking.status = "cancelled"
        booking.save()
        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"], url_path="set-status")
    def set_status(self, request, pk=None):
        if not request.user.is_staff:
            return Response({"detail": "Staff only."}, status=status.HTTP_403_FORBIDDEN)
        booking = self.get_object()
        new_status = request.data.get("status")
        if new_status not in dict(Booking.STATUS_CHOICES):
            return Response({"detail": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST)
        booking.status = new_status
        booking.save()
        return Response(self.get_serializer(booking).data)


class SlotsView(APIView):
    """GET /api/slots/?stylist=1&date=2026-12-10 returns each hour and whether it is free."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        stylist_id = request.query_params.get("stylist")
        day = request.query_params.get("date")
        if not stylist_id or not day:
            return Response({"detail": "stylist and date are required."},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            day = date_cls.fromisoformat(day)
        except ValueError:
            return Response({"detail": "Use the date format YYYY-MM-DD."},
                            status=status.HTTP_400_BAD_REQUEST)

        taken = set(
            Booking.objects.filter(stylist_id=stylist_id, date=day)
            .exclude(status="cancelled")
            .values_list("time", flat=True)
        )
        slots = []
        for hour in range(OPEN_HOUR, CLOSE_HOUR):
            t = time(hour, 0)
            slots.append({"time": t.strftime("%H:%M"), "free": t not in taken})
        return Response(slots)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(user_data(user, token), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        user = authenticate(username=request.data.get("username"),
                            password=request.data.get("password"))
        if not user:
            return Response({"detail": "Wrong username or password."},
                            status=status.HTTP_400_BAD_REQUEST)
        token, _ = Token.objects.get_or_create(user=user)
        return Response(user_data(user, token))


def mark_payment(payment, result_code, description, receipt=""):
    """Saves the result of a payment and confirms the booking when it is paid."""
    payment.result_desc = description[:255]
    if str(result_code) == "0":
        payment.status = "paid"
        payment.mpesa_receipt = receipt
        if payment.booking.status == "pending":
            payment.booking.status = "confirmed"
            payment.booking.save()
    else:
        payment.status = "failed"
    payment.save()


class PayView(APIView):
    """POST /api/bookings/<id>/pay/ with {"phone": "0712345678"} sends the STK push."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        booking = get_object_or_404(Booking, pk=pk, customer=request.user)
        if booking.status == "cancelled":
            return Response({"detail": "This booking is cancelled."},
                            status=status.HTTP_400_BAD_REQUEST)

        existing = Payment.objects.filter(booking=booking).first()
        if existing and existing.status == "paid":
            return Response({"detail": "This booking is already paid."},
                            status=status.HTTP_400_BAD_REQUEST)

        phone = normalize_phone(request.data.get("phone", ""))
        if not phone:
            return Response({"detail": "Enter a valid Safaricom number, e.g. 0712345678."},
                            status=status.HTTP_400_BAD_REQUEST)

        try:
            result = stk_push(phone, booking.service.price, f"BarberBook-{booking.id}")
        except requests.RequestException:
            return Response({"detail": "Could not reach M-Pesa. Try again."},
                            status=status.HTTP_502_BAD_GATEWAY)

        if str(result.get("ResponseCode")) != "0":
            message = result.get("errorMessage") or result.get("ResponseDescription") or "M-Pesa rejected the request."
            return Response({"detail": message}, status=status.HTTP_400_BAD_REQUEST)

        Payment.objects.update_or_create(
            booking=booking,
            defaults={
                "amount": booking.service.price,
                "phone": phone,
                "status": "pending",
                "checkout_request_id": result["CheckoutRequestID"],
                "mpesa_receipt": "",
                "result_desc": "",
            },
        )
        return Response({"detail": result.get("CustomerMessage", "Check your phone to enter your PIN."),
                         "status": "pending"})


class PaymentStatusView(APIView):
    """GET /api/bookings/<id>/payment-status/ asks M-Pesa how the payment went."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        qs = Booking.objects.all() if request.user.is_staff else Booking.objects.filter(customer=request.user)
        booking = get_object_or_404(qs, pk=pk)
        payment = Payment.objects.filter(booking=booking).first()
        if not payment:
            return Response({"status": "unpaid"})

        if payment.status == "pending" and payment.checkout_request_id:
            try:
                data = stk_query(payment.checkout_request_id)
                code = data.get("ResultCode")
                if code is not None and str(code) != "":
                    mark_payment(payment, code, data.get("ResultDesc", ""))
            except requests.RequestException:
                pass  # keep the current status and let the page try again

        return Response({"status": payment.status, "receipt": payment.mpesa_receipt,
                         "message": payment.result_desc})


class MpesaCallbackView(APIView):
    """Safaricom calls this when the customer finishes (or cancels) the payment."""
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        cb = request.data.get("Body", {}).get("stkCallback", {})
        payment = Payment.objects.filter(checkout_request_id=cb.get("CheckoutRequestID")).first()
        if payment and payment.status == "pending":
            receipt = ""
            for item in cb.get("CallbackMetadata", {}).get("Item", []):
                if item.get("Name") == "MpesaReceiptNumber":
                    receipt = str(item.get("Value", ""))
            mark_payment(payment, cb.get("ResultCode"), cb.get("ResultDesc", ""), receipt)
        return Response({"ResultCode": 0, "ResultDesc": "Accepted"})