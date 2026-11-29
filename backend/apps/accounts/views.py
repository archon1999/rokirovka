import uuid

from django.contrib.auth import authenticate, login, logout
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from apps.play.fair_play_bans import active_bans
from common.api import integer, member

from .models import Account
from .validation import signup_email, signup_password


class AuthThrottle(AnonRateThrottle):
    scope = "auth"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


def identity(user):
    if not user.is_authenticated:
        return None
    return {
        "id": user.id,
        "name": user.display_name,
        "email": user.email,
        "is_guest": user.is_guest,
        "can_access_admin": user.can_access_admin,
        "live_play_until": active_bans().filter(user=user).values_list("expires_at", flat=True).first(),
        "puzzle_rating": user.puzzle_rating,
        "play_rating": user.play_rating,
        "daily_goal": user.daily_goal,
    }


@api_view(["GET"])
def session_view(request):
    return Response({"user": identity(request.user), "csrf": get_token(request)})


@api_view(["POST"])
@throttle_classes([AuthThrottle])
@csrf_protect
def guest(request):
    if request.user.is_authenticated:
        return Response({"user": identity(request.user)})
    user = Account(username=f"guest_{uuid.uuid4().hex}", is_guest=True)
    user.set_unusable_password()
    user.save()
    login(request, user)
    return Response({"user": identity(user), "csrf": get_token(request)}, status=201)


@api_view(["POST"])
@throttle_classes([AuthThrottle])
@csrf_protect
def register(request):
    name = str(request.data.get("name", "")).strip()
    email = str(request.data.get("email", "")).strip().lower()
    password = str(request.data.get("password", ""))
    if not 2 <= len(name) <= 80:
        raise ValidationError({"name": "Ism 2–80 belgidan iborat bo‘lsin."})
    signup_email(email)
    user = request.user if request.user.is_authenticated and request.user.is_guest else Account()
    if request.user.is_authenticated and not request.user.is_guest:
        raise ValidationError("Siz allaqachon akkauntga kirgansiz.")
    user.email, user.first_name = email, name
    signup_password(password, user)
    if Account.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
        raise ValidationError({"email": "Bu email bilan akkaunt mavjud."})
    user.username = user.username or f"user_{uuid.uuid4().hex}"
    user.is_guest = False
    user.set_password(password)
    try:
        with transaction.atomic():
            user.save()
    except IntegrityError:
        raise ValidationError({"email": "Bu email bilan akkaunt mavjud."})
    login(request, user)
    return Response({"user": identity(user), "csrf": get_token(request)}, status=201)


@api_view(["POST"])
@throttle_classes([AuthThrottle])
@csrf_protect
def sign_in(request):
    email = str(request.data.get("email", "")).strip().lower()
    found = Account.objects.filter(email__iexact=email, is_guest=False).first()
    user = authenticate(
        request, username=found.username if found else "", password=request.data.get("password", "")
    )
    if not user:
        raise ValidationError("Email yoki parol noto‘g‘ri.")
    login(request, user)
    return Response({"user": identity(user), "csrf": get_token(request)})


@api_view(["POST"])
@csrf_protect
def sign_out(request):
    logout(request)
    return Response({"user": None, "csrf": get_token(request)})


@api_view(["PATCH"])
def preferences(request):
    user = member(request)
    if "daily_goal" in request.data:
        goal = integer(request.data["daily_goal"])
        if goal not in (5, 10, 20, 30):
            raise ValidationError("Maqsad 5, 10, 20 yoki 30 bo‘lsin.")
        user.daily_goal = goal
    if "name" in request.data:
        name = str(request.data["name"]).strip()
        if not 2 <= len(name) <= 80:
            raise ValidationError("Ism 2–80 belgidan iborat bo‘lsin.")
        user.first_name = name
    user.save(update_fields=["first_name", "daily_goal"])
    return Response({"user": identity(user)})
