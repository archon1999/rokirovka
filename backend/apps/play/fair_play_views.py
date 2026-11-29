from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .fair_play import game_restricting_analysis, review_candidates
from .fair_play_bans import active_bans, lock_live_accounts
from .models import FairPlayBan, FairPlayReview, Game


@never_cache
@require_GET
def analysis_access(request):
    return JsonResponse({"game": game_restricting_analysis(request.user)})


def require_moderator(user):
    if not user.is_authenticated or not user.can_access_admin:
        raise PermissionDenied("Bu sahifa uchun superuser huquqi kerak.")


@never_cache
@api_view(["GET"])
def review_queue(request):
    require_moderator(request.user)
    restricted = active_bans().values("user_id")
    rows = list(
        review_candidates().exclude(
            Q(white=True, game__white_id__in=restricted) | Q(white=False, game__black_id__in=restricted)
        )[:50]
    )
    games = Game.objects.select_related("white", "black").in_bulk([row["game_id"] for row in rows])
    cases = []
    for row in rows:
        game = games.get(row["game_id"])
        if game:
            cases.append(
                {
                    "game": str(game.pk),
                    "side": "white" if row["white"] else "black",
                    "white": game.white.display_name if game.white else "Oq",
                    "black": game.black.display_name if game.black else "Qora",
                    "live": game.status == "active",
                    "matched": row["matched"],
                    "checked": row["checked"],
                    "first_match": row["first_match"],
                }
            )
    bans = [
        {"id": ban.pk, "name": ban.user.display_name, "expires_at": ban.expires_at, "evidence": ban.evidence}
        for ban in active_bans().select_related("user").order_by("-issued_at")
    ]
    return Response({"cases": cases, "bans": bans})


@never_cache
@api_view(["POST"])
@transaction.atomic
def acknowledge(request, pk):
    require_moderator(request.user)
    side = request.data.get("side")
    if side not in ("white", "black"):
        raise ValidationError("Tomonni tanlang.")
    fields = {"game_id": pk, "white": side == "white"}
    user_id = Game.objects.filter(pk=pk).values_list(f"{side}_id", flat=True).first()
    lock_live_accounts([user_id])
    if review_candidates().filter(**fields).exists():
        FairPlayReview.objects.get_or_create(**fields, defaults={"reviewer": request.user})
    return Response(status=204)


@never_cache
@api_view(["POST"])
@transaction.atomic
def lift_ban(request, pk):
    require_moderator(request.user)
    ban = get_object_or_404(FairPlayBan, pk=pk)
    lock_live_accounts([ban.user_id])
    active_bans().filter(pk=pk).update(lifted_at=timezone.now(), lifted_by=request.user)
    return Response(status=204)
