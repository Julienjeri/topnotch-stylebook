from datetime import datetime

from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Booking, Payment, Service, Stylist


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = ["id", "name", "category", "price", "duration_minutes", "description", "is_active"]


class StylistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stylist
        fields = ["id", "name", "specialty", "phone", "is_active"]


class BookingSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(source="service.name", read_only=True)
    stylist_name = serializers.CharField(source="stylist.name", read_only=True)
    price = serializers.IntegerField(source="service.price", read_only=True)
    customer_name = serializers.SerializerMethodField()
    payment_status = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id", "customer", "customer_name", "service", "service_name",
            "stylist", "stylist_name", "price", "date", "time",
            "status", "payment_status", "created_at",
        ]
        read_only_fields = ["customer", "status", "created_at"]

    def get_customer_name(self, obj):
        return obj.customer.get_full_name() or obj.customer.username
    def get_payment_status(self, obj):
        payment = Payment.objects.filter(booking=obj).first()
        return payment.status if payment else "unpaid"

    def validate(self, data):
        service = data["service"]
        stylist = data["stylist"]
        date = data["date"]
        time = data["time"]

        if not service.is_active or not stylist.is_active:
            raise serializers.ValidationError("That service or stylist is not available.")

        # A barber can't do salon services and the other way round
        if stylist.specialty != "both" and stylist.specialty != service.category:
            raise serializers.ValidationError(
                f"{stylist.name} does not offer {service.category} services."
            )

        if datetime.combine(date, time) <= datetime.now():
            raise serializers.ValidationError("Choose a time in the future.")

        # The double-booking check (MariaDB can't do this with a constraint)
        already_booked = Booking.objects.filter(
            stylist=stylist, date=date, time=time
        ).exclude(status="cancelled")
        if already_booked.exists():
            raise serializers.ValidationError(
                "That time is already booked. Please choose another."
            )

        return data


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ["username", "email", "first_name", "password"]

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("That username is taken.")
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)