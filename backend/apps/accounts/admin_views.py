from datetime import timedelta

from django.contrib.auth.views import redirect_to_login
from django.core.paginator import Paginator
from django.db.models import Count, F, Q, Sum
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_safe

from apps.academy.models import LessonProgress
from apps.play.models import Game
from apps.training.models import PuzzleAttempt
from common import seo

from .models import Account, DailyVisitCount
from .visits import AUDIENCES, BROWSERS, DEVICES, SECTIONS, SOURCES


def audience_counts(rows):
    grouped = {
        row["audience"]: row
        for row in rows.values("audience").annotate(views=Sum("page_views"), sessions=Sum("visits"))
    }
    return [
        {"label": label, **grouped.get(audience, {"views": 0, "sessions": 0})}
        for audience, label in AUDIENCES.items()
    ]


def breakdown(rows, field, labels, metric):
    grouped = rows.values(field).annotate(
        anonymous=Sum(metric, filter=Q(audience="anonymous"), default=0),
        guest=Sum(metric, filter=Q(audience="guest"), default=0),
        total=Sum(metric),
    ).filter(total__gt=0).order_by("-total", field)
    return [{"label": labels.get(row[field], row[field]), **row} for row in grouped]


def guest_profiles(guests):
    guests = list(guests)
    ids = [guest.pk for guest in guests]
    puzzles = {
        row["user_id"]: row
        for row in PuzzleAttempt.objects.filter(user_id__in=ids).values("user_id").annotate(
            attempts=Count("pk"), solved=Count("pk", filter=Q(solved=True)),
        )
    }
    lessons = {
        row["user_id"]: row["total"]
        for row in LessonProgress.objects.filter(
            user_id__in=ids, completed_at__isnull=False,
        ).values("user_id").annotate(total=Count("pk"))
    }
    games = {guest_id: 0 for guest_id in ids}
    white = Game.objects.filter(white_id__in=ids)
    black = Game.objects.filter(black_id__in=ids).filter(
        Q(white__isnull=True) | ~Q(white_id=F("black_id")),
    )
    for field, matches in (("white_id", white), ("black_id", black)):
        for row in matches.values(field).annotate(total=Count("pk")):
            games[row[field]] += row["total"]
    return [
        {
            "id": guest.pk,
            "name": guest.display_name,
            "created_at": guest.date_joined,
            "page_views": guest.guest_page_views,
            "games": games[guest.pk],
            "lessons": lessons.get(guest.pk, 0),
            "attempts": puzzles.get(guest.pk, {}).get("attempts", 0),
            "solved": puzzles.get(guest.pk, {}).get("solved", 0),
            "last_seen": guest.guest_last_seen_at or guest.last_login,
        }
        for guest in guests
    ]


@never_cache
@require_safe
def admin_dashboard(request):
    user = request.user
    if not user.is_authenticated or user.is_guest:
        return redirect_to_login(request.get_full_path(), "/login")
    response = seo.document(request)
    if not user.can_access_admin and response.status_code == 200:
        response.status_code = 403
    return response


@never_cache
@require_GET
def visitor_report(request):
    if not request.user.is_authenticated or not request.user.can_access_admin:
        return JsonResponse({"detail": "Bu sahifa uchun superuser huquqi kerak."}, status=403)

    selected = request.GET.get("days", "7")
    days = int(selected) if selected in ("7", "30", "90") else 7
    today = timezone.localdate()
    start = today - timedelta(days=days - 1)
    rows = DailyVisitCount.objects.filter(day__range=(start, today))
    daily = {
        row["day"]: row
        for row in rows.values("day").annotate(
            anonymous=Sum("visits", filter=Q(audience="anonymous"), default=0),
            guest=Sum("visits", filter=Q(audience="guest"), default=0),
            views=Sum("page_views"),
        )
    }
    guests = Account.objects.filter(is_guest=True)
    profiles = Paginator(guests.order_by(
        F("guest_last_seen_at").desc(nulls_last=True), "-date_joined", "-pk",
    ), 15)
    page = profiles.get_page(request.GET.get("page", "1"))
    return JsonResponse({
        "days": days,
        "guest_count": profiles.count,
        "new_guests": guests.filter(date_joined__date__range=(start, today)).count(),
        "audiences": audience_counts(rows),
        "daily": [
            {"day": day, **daily.get(day, {"anonymous": 0, "guest": 0, "views": 0})}
            for day in (start + timedelta(days=offset) for offset in range(days))
        ],
        "breakdowns": [
            {"title": "Qurilmalar", "metric": "Ko‘rishlar", "rows": breakdown(rows, "device", DEVICES, "page_views")},
            {"title": "Brauzerlar", "metric": "Ko‘rishlar", "rows": breakdown(rows, "browser", BROWSERS, "page_views")},
            {"title": "Kirish manbasi", "metric": "Tashriflar", "rows": breakdown(rows, "source", SOURCES, "visits")},
            {"title": "Ochilgan bo‘limlar", "metric": "Ko‘rishlar", "rows": breakdown(rows, "section", SECTIONS, "page_views")},
        ],
        "guest_profiles": guest_profiles(page.object_list),
        "guest_page": page.number,
        "guest_pages": profiles.num_pages,
    })
