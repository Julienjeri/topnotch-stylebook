from django.contrib import admin
from .models import Service, Stylist, Booking, Payment
# Register your models here.

admin.site.register(Service)
admin.site.register(Stylist)
admin.site.register(Booking)
admin.site.register(Payment)