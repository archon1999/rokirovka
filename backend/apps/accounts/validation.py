from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from rest_framework.exceptions import ValidationError


def signup_email(value):
    try:
        validate_email(value)
    except DjangoValidationError:
        raise ValidationError({"email": "Email manzilini to‘liq kiriting, masalan: ism@example.com."})


def signup_password(value, user):
    try:
        validate_password(value, user)
    except DjangoValidationError as exc:
        messages = {
            "password_too_similar": "Parol ism yoki email manziliga juda o‘xshash. Boshqa parol tanlang.",
            "password_too_common": "Bu parol juda keng tarqalgan. Boshqa parol tanlang.",
            "password_entirely_numeric": "Parol faqat raqamlardan iborat bo‘lmasin.",
        }
        errors = []
        for error in exc.error_list:
            if error.code == "password_too_short":
                minimum = (error.params or {}).get("min_length", 8)
                errors.append(f"Parol kamida {minimum} ta belgidan iborat bo‘lsin.")
            else:
                errors.append(messages.get(error.code, "Murakkabroq parol tanlab, qayta urinib ko‘ring."))
        raise ValidationError({"password": errors})
