from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (BookingViewSet, LoginView, MpesaCallbackView, PayView,
                    PaymentStatusView, RegisterView, ServiceViewSet,
                    SlotsView, StylistViewSet)

router = DefaultRouter()
router.register("services", ServiceViewSet, basename="service")
router.register("stylists", StylistViewSet, basename="stylist")
router.register("bookings", BookingViewSet, basename="booking")

urlpatterns = [
    path("", include(router.urls)),
    path("slots/", SlotsView.as_view()),
        path("bookings/<int:pk>/pay/", PayView.as_view()),
    path("bookings/<int:pk>/payment-status/", PaymentStatusView.as_view()),
    path("mpesa/callback/", MpesaCallbackView.as_view()),
    path("auth/register/", RegisterView.as_view()),
    path("auth/login/", LoginView.as_view()),
]