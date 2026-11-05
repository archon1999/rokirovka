from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from common.api import member

from .models import RaceRoom, TrainingRun
from .services import load_puzzle, select_puzzles


def room_payload(room, user):
    runs = list(room.runs.select_related("user").order_by("-score", "mistakes", "created_at"))
    own = next((run for run in runs if user.is_authenticated and run.user_id == user.pk), None)
    now = timezone.now()
    finished = bool(
        room.starts_at
        and ((room.expires_at and room.expires_at <= now) or (runs and all(run.finished for run in runs)))
    )
    return {
        "id": str(room.id),
        "owner_id": room.owner_id,
        "starts_at": room.starts_at,
        "expires_at": room.expires_at,
        "server_now": now,
        "finished": finished,
        "run_id": str(own.id) if own else None,
        "players": [
            {"id": r.user_id, "name": r.user.display_name, "score": r.score, "mistakes": r.mistakes}
            for r in runs
        ],
    }


@api_view(["POST"])
@transaction.atomic
def create(request):
    user = member(request)
    ids = select_puzzles(user, "race")
    room = RaceRoom.objects.create(owner=user, puzzle_ids=ids)
    run = TrainingRun(user=user, mode="race", room=room, puzzle_ids=ids)
    load_puzzle(run)
    run.save()
    return Response(room_payload(room, user), status=201)


@api_view(["GET", "POST"])
@transaction.atomic
def detail(request, pk):
    room = get_object_or_404(RaceRoom.objects.select_for_update(), pk=pk)
    if request.method == "POST":
        user = member(request)
        if not room.runs.filter(user=user).exists():
            if room.starts_at:
                raise ValidationError("Poyga boshlanib bo‘lgan. Keyingi poygani yarating.")
            if room.runs.count() >= 8:
                raise ValidationError("Poygada sakkiz ishtirokchi bor. Xona to‘lgan.")
            run = TrainingRun(user=user, mode="race", room=room, puzzle_ids=room.puzzle_ids)
            load_puzzle(run)
            run.save()
    return Response(room_payload(room, request.user))


@api_view(["POST"])
@transaction.atomic
def start(request, pk):
    user = member(request)
    room = get_object_or_404(RaceRoom.objects.select_for_update(), pk=pk)
    if room.owner_id != user.pk:
        raise PermissionDenied("Poygani xona egasi boshlaydi.")
    if room.starts_at:
        return Response(room_payload(room, user))
    if room.runs.count() < 2:
        raise ValidationError("Boshlash uchun kamida ikki ishtirokchi kerak.")
    room.starts_at = timezone.now() + timedelta(seconds=3)
    room.expires_at = room.starts_at + timedelta(minutes=3)
    room.save()
    room.runs.update(expires_at=room.expires_at)
    return Response(room_payload(room, user))
