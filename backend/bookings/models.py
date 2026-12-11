from django.db import models
from django.conf import settings

# Create your models here.


class Service(models.Model):
    CATEGORY_CHOICES = [("barber", "Barber"), ("salon", "Salon")]

    name = models.CharField(max_length=100)
    category = models.CharField(max_length=10, choices=CATEGORY_CHOICES)
    price = models.PositiveIntegerField(help_text="Price in KES")
    duration_minutes = models.PositiveIntegerField(default=30)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.category})"


class Stylist(models.Model):
    SPECIALTY_CHOICES = [
        ("barber", "Barber"),
        ("salon", "Salon"),
        ("both", "Both"),
    ]

    name = models.CharField(max_length=100)
    specialty = models.CharField(max_length=10, choices=SPECIALTY_CHOICES)
    phone = models.CharField(max_length=15, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Booking(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
        ("completed", "Completed"),
    ]

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings"
    )
    service = models.ForeignKey(Service, on_delete=models.PROTECT)
    stylist = models.ForeignKey(Stylist, on_delete=models.PROTECT)
    date = models.DateField()
    time = models.TimeField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return f"{self.customer} - {self.service} on {self.date} {self.time}"


class Payment(models.Model):
    STATUS_CHOICES = [("pending", "Pending"), ("paid", "Paid"), ("failed", "Failed")]

    booking = models.OneToOneField(Booking, on_delete=models.CASCADE)
    amount = models.PositiveIntegerField()
    phone = models.CharField(max_length=15)
    mpesa_receipt = models.CharField(max_length=30, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")
    checkout_request_id = models.CharField(max_length=100, blank=True)
    result_desc = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.booking} - {self.status}"