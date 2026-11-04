import re

from django.db import transaction
from django.db.models import F
from django.db.models.functions import Coalesce, Greatest
from django.utils import timezone
from django.views.decorators.csrf import csrf_protect
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle

from .models import Account, DailyVisitCount

AUDIENCES = {"anonymous": "Akkauntsiz", "guest": "Mehmon akkaunti"}
SECTIONS = {
    "home": "Bosh sahifa",
    "learning": "O‘rganish",
    "puzzles": "Mashqlar",
    "play": "O‘ynash",
    "analysis": "Tahlil",
    "library": "Kutubxona",
    "tournaments": "Turnirlar",
    "uzbekistan": "O‘zbekiston",
    "ratings": "Jahon reytingi",
    "master_games": "Mashhur partiyalar",
    "profile": "Mashg‘ulotlarim",
}
DEVICES = {"desktop": "Kompyuter", "mobile": "Telefon", "tablet": "Planshet", "other": "Noma’lum"}
BROWSERS = {
    "chrome": "Chrome", "safari": "Safari", "firefox": "Firefox", "edge": "Edge",
    "opera": "Opera", "other": "Boshqa",
}
SOURCES = {
    "direct": "To‘g‘ridan-to‘g‘ri / noma’lum",
    "search": "Qidiruv",
    "social": "Ijtimoiy tarmoq / messenjer",
    "referral": "Boshqa sayt",
}


class VisitThrottle(SimpleRateThrottle):
    scope = "visits"
    rate = "120/min"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


def client_categories(agent):
    agent = agent.lower()
    if "ipad" in agent or "tablet" in agent or ("android" in agent and "mobile" not in agent):
        device = "tablet"
    elif any(token in agent for token in ("mobile", "iphone", "android")):
        device = "mobile"
    elif agent:
        device = "desktop"
    else:
        device = "other"
    for family, markers in (
        ("edge", ("edg/", "edga/", "edgios/")),
        ("opera", ("opr/", "opios/")),
        ("firefox", ("firefox/", "fxios/")),
        ("chrome", ("chrome/", "crios/")),
        ("safari", ("safari/",)),
    ):
        if any(marker in agent for marker in markers):
            return device, family
    return device, "other"


@api_view(["POST"])
@throttle_classes([VisitThrottle])
@csrf_protect
def record_visit(request):
    user = request.user
    if user.is_authenticated and not user.is_guest:
        return Response(status=204)
    if request.headers.get("Sec-GPC") == "1" or request.headers.get("DNT") == "1":
        return Response(status=204)
    agent = request.headers.get("User-Agent", "")[:512]
    if re.search(r"bot|spider|crawl|headless|preview", agent, re.I):
        return Response(status=204)
    payload = request.data
    if not isinstance(payload, dict) or set(payload) != {"section", "source", "new_visit"}:
        raise ValidationError("Tashrif ma’lumotlari noto‘g‘ri.")
    section, source, new_visit = payload["section"], payload["source"], payload["new_visit"]
    if (
        not isinstance(section, str) or section not in SECTIONS
        or not isinstance(source, str) or source not in SOURCES
        or type(new_visit) is not bool
    ):
        raise ValidationError("Tashrif ma’lumotlari noto‘g‘ri.")
    now = timezone.now()
    device, browser = client_categories(agent)
    audience = "guest" if user.is_authenticated else "anonymous"
    with transaction.atomic():
        bucket, _ = DailyVisitCount.objects.get_or_create(
            day=timezone.localdate(now), audience=audience, section=section,
            source=source, device=device, browser=browser,
        )
        DailyVisitCount.objects.filter(pk=bucket.pk).update(
            page_views=F("page_views") + 1, visits=F("visits") + int(new_visit),
        )
        if audience == "guest":
            Account.objects.filter(pk=user.pk, is_guest=True).update(
                guest_page_views=F("guest_page_views") + 1,
                guest_last_seen_at=Greatest(Coalesce("guest_last_seen_at", now), now),
            )
    return Response(status=204)
