from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view
from rest_framework.response import Response

from apps.academy.study_data import TOPIC_GUIDANCE
from common.api import member

from .models import Puzzle, TrainingRun
from .services import THEMES, finish_puzzle, load_puzzle, play_move, run_payload, start_run


def require_started(run):
    from django.utils import timezone
    from rest_framework.exceptions import ValidationError

    if run.room_id and (not run.room.starts_at or run.room.starts_at > timezone.now()):
        raise ValidationError("Poyga boshlanishini kuting.")


@api_view(["GET"])
def catalog(request):
    puzzles = list(Puzzle.objects.values_list("themes", flat=True))
    return Response(
        {
            "total": len(puzzles),
            "themes": [
                {
                    "key": key,
                    "title": title,
                    "count": sum(1 for themes in puzzles if key == "all" or key in themes),
                    **TOPIC_GUIDANCE.get(key, {}),
                }
                for key, title in THEMES.items()
            ],
        }
    )


@api_view(["POST"])
def begin(request):
    user = member(request)
    return Response(
        run_payload(
            start_run(
                user,
                request.data.get("mode", "practice"),
                request.data.get("theme", ""),
                request.data.get("count"),
                resume_daily=request.data.get("resume_daily") is True,
            )
        ),
        status=201,
    )


@api_view(["GET", "DELETE"])
def run_detail(request, pk):
    run = get_object_or_404(TrainingRun, pk=pk, user=member(request))
    if request.method == "DELETE":
        run.finished = True
        run.save(update_fields=["finished"])
    return Response(run_payload(run))


@api_view(["POST"])
def move(request, pk):
    user = member(request)
    get_object_or_404(TrainingRun, pk=pk, user=user)
    return Response(play_move(user, pk, str(request.data.get("move", ""))))


@api_view(["POST"])
@transaction.atomic
def next_puzzle(request, pk):
    run = get_object_or_404(TrainingRun.objects.select_for_update(), pk=pk, user=member(request))
    require_started(run)
    from rest_framework.exceptions import ValidationError

    if run.finished:
        return Response(run_payload(run))
    if not run.puzzle_done:
        raise ValidationError("Avval mashqni bajaring yoki yechimni oching.")
    run.index += 1
    load_puzzle(run)
    run.save()
    return Response(run_payload(run))


@api_view(["POST"])
@transaction.atomic
def reveal(request, pk):
    run = get_object_or_404(TrainingRun.objects.select_for_update(), pk=pk, user=member(request))
    require_started(run)
    if not run.finished and not run.puzzle_done:
        puzzle = Puzzle.objects.get(pk=run.puzzle_ids[run.index])
        finish_puzzle(run, puzzle, False)
        run.save()
    return Response(run_payload(run))
