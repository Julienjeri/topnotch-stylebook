from django.contrib import admin

from .models import Booking, Payment, Service, Stylist


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "duration_minutes", "is_active")
    list_filter = ("category", "is_active")


@admin.register(Stylist)
class StylistAdmin(admin.ModelAdmin):
    list_display = ("name", "specialty", "phone", "is_active")
    list_filter = ("specialty", "is_active")


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("customer", "service", "stylist", "date", "time", "status")
    list_filter = ("status", "date")


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("booking", "amount", "phone", "status", "mpesa_receipt")
    list_filter = ("status",)