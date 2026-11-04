from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Lower


class Account(AbstractUser):
    is_guest = models.BooleanField(default=False)
    puzzle_rating = models.PositiveIntegerField(default=1000)
    play_rating = models.PositiveIntegerField(default=1200)
    daily_goal = models.PositiveSmallIntegerField(default=10)
    guest_last_seen_at = models.DateTimeField(null=True, blank=True, editable=False)
    guest_page_views = models.PositiveBigIntegerField(default=0, editable=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                Lower("email"), condition=~models.Q(email=""), name="unique_account_email"
            )
        ]

    @property
    def display_name(self):
        return self.first_name or (f"Mehmon {self.pk}" if self.is_guest else self.username)

    @property
    def can_access_admin(self):
        return self.is_active and self.is_staff and self.is_superuser and not self.is_guest


class DailyVisitCount(models.Model):
    day = models.DateField()
    audience = models.CharField(max_length=12)
    section = models.CharField(max_length=16)
    device = models.CharField(max_length=12)
    browser = models.CharField(max_length=12)
    source = models.CharField(max_length=12)
    page_views = models.PositiveBigIntegerField(default=0)
    visits = models.PositiveBigIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["day", "audience", "section", "device", "browser", "source"],
                name="unique_daily_visit_dimensions",
            )
        ]
