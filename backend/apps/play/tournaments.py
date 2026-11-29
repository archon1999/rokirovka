from django.db import transaction
from django.db.models import Count
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from common.api import integer, member

from .fair_play_bans import lock_live_accounts, require_live_play
from .models import Tournament, TournamentEntry
from .services import export_pgn, finish, time_control
from .tournament_state import complete, standings, start_round, synchronize


def can_join(tournament, entry):
    if tournament.status == "registration":
        return True
    if tournament.status != "active" or tournament.current_round >= tournament.rounds:
        return False
    return bool(entry) or tournament.current_round <= tournament.rounds // 2


def payload(tournament, user):
    entries = list(tournament.entries.select_related("user"))
    games = list(tournament.games.select_related("white", "black").order_by("-round", "created_at", "pk"))
    entry = next((item for item in entries if user.is_authenticated and item.user_id == user.pk), None)
    mine = next(
        (
            game
            for game in games
            if user.is_authenticated and user.pk in (game.white_id, game.black_id) and game.status == "active"
        ),
        None,
    )
    rows = standings(tournament, entries, games)
    current = [game for game in games if game.round == tournament.current_round]
    now = timezone.now()
    return {
        "id": str(tournament.pk),
        "title": tournament.title,
        "description": tournament.description,
        "owner_id": tournament.owner_id,
        "owner_name": tournament.owner.display_name,
        "status": tournament.status,
        "rounds": tournament.rounds,
        "current_round": tournament.current_round,
        "minutes": tournament.initial_ms // 60000,
        "increment": tournament.increment_ms // 1000,
        "max_players": tournament.max_players,
        "participants": len(entries),
        "active_players": sum(not item.withdrawn for item in entries),
        "auto_rounds": tournament.auto_rounds,
        "round_interval": tournament.round_interval,
        "starts_at": tournament.starts_at,
        "next_round_at": tournament.next_round_at,
        "finished_at": tournament.finished_at,
        "finish_reason": tournament.finish_reason,
        "revision": tournament.revision,
        "server_now": now,
        "created_at": tournament.created_at,
        "standings": rows,
        "joined": bool(entry and not entry.withdrawn),
        "registered": bool(entry),
        "can_join": can_join(tournament, entry),
        "my_game": str(mine.pk) if mine else None,
        "my_bye": bool(entry and tournament.current_round in entry.bye_rounds),
        "round_games": len(current),
        "round_finished": sum(game.status == "finished" for game in current),
        "can_advance": tournament.status in ("registration", "active")
        and not any(game.status == "active" for game in games)
        and sum(not item.withdrawn for item in entries) >= 2,
        "winner_ids": [row["user_id"] for row in rows if row["rank"] == 1]
        if tournament.status == "finished"
        else [],
        "games": [
            {
                "id": str(game.pk),
                "round": game.round,
                "white": game.white.display_name if game.white else "Oq tomon",
                "black": game.black.display_name if game.black else "Qora tomon",
                "white_id": game.white_id,
                "black_id": game.black_id,
                "result": game.result,
                "status": game.status,
                "termination": game.termination,
                "fen": game.fen,
                "white_ms": game.white_ms,
                "black_ms": game.black_ms,
                "last_move_at": game.last_move_at,
            }
            for game in games
        ],
    }


def settings(data, tournament=None):
    title = str(data.get("title", tournament.title if tournament else "")).strip()
    description = str(data.get("description", tournament.description if tournament else "")).strip()
    rounds = integer(data.get("rounds", tournament.rounds if tournament else 3))
    capacity = integer(data.get("max_players", tournament.max_players if tournament else 32))
    interval = integer(data.get("round_interval", tournament.round_interval if tournament else 15))
    auto = data.get("auto_rounds", tournament.auto_rounds if tournament else True)
    if not 3 <= len(title) <= 100:
        raise ValidationError({"title": "Turnir nomi 3–100 belgidan iborat bo‘lsin."})
    if len(description) > 600:
        raise ValidationError({"description": "Tavsif 600 belgidan oshmasin."})
    if not 1 <= rounds <= 11 or not 2 <= capacity <= 128:
        raise ValidationError("1–11 tur va 2–128 ishtirokchini tanlang.")
    if interval not in (5, 15, 30, 60, 120) or not isinstance(auto, bool):
        raise ValidationError("Turlar oralig‘i noto‘g‘ri.")
    if tournament and capacity < tournament.entries.count():
        raise ValidationError("Limit ro‘yxatdagi ishtirokchilar sonidan kam bo‘lmasin.")
    time = {
        "minutes": tournament.initial_ms // 60000 if tournament else 5,
        "increment": tournament.increment_ms // 1000 if tournament else 3,
        **data,
    }
    initial, increment = time_control(time)
    starts_at = tournament.starts_at if tournament else None
    if "starts_at" in data:
        starts_at = None
        if data["starts_at"]:
            try:
                starts_at = parse_datetime(str(data["starts_at"]))
            except ValueError:
                pass
            if not starts_at or timezone.is_naive(starts_at) or starts_at <= timezone.now():
                raise ValidationError({"starts_at": "Kelajakdagi vaqtni vaqt mintaqasi bilan kiriting."})
    return {
        "title": title,
        "description": description,
        "rounds": rounds,
        "max_players": capacity,
        "auto_rounds": auto,
        "round_interval": interval,
        "starts_at": starts_at,
        "initial_ms": initial,
        "increment_ms": increment,
    }


@api_view(["GET", "POST"])
def collection(request):
    if request.method == "GET":
        items = (
            Tournament.objects.annotate(participants=Count("entries"))
            .select_related("owner")
            .order_by("-created_at")[:100]
        )
        mine = (
            set(TournamentEntry.objects.filter(user=request.user).values_list("tournament_id", flat=True))
            if request.user.is_authenticated
            else set()
        )
        return Response(
            [
                {
                    "id": str(item.pk),
                    "title": item.title,
                    "description": item.description,
                    "status": item.status,
                    "rounds": item.rounds,
                    "current_round": item.current_round,
                    "participants": item.participants,
                    "max_players": item.max_players,
                    "minutes": item.initial_ms // 60000,
                    "increment": item.increment_ms // 1000,
                    "starts_at": item.starts_at,
                    "created_at": item.created_at,
                    "owner_name": item.owner.display_name,
                    "mine": item.pk in mine
                    or (request.user.is_authenticated and item.owner_id == request.user.pk),
                }
                for item in items
            ]
        )
    user = member(request)
    values = settings(request.data)
    participate = request.data.get("participate", True)
    if not isinstance(participate, bool):
        raise ValidationError("Qatnashish sozlamasi noto‘g‘ri.")
    with transaction.atomic():
        if participate:
            lock_live_accounts([user.pk])
            require_live_play(user)
        tournament = Tournament.objects.create(owner=user, **values)
        if participate:
            TournamentEntry.objects.create(tournament=tournament, user=user, rating=user.play_rating)
        return Response(payload(tournament, user), status=201)


@api_view(["GET", "POST", "DELETE", "PATCH"])
@transaction.atomic
def detail(request, pk):
    tournament = get_object_or_404(Tournament.objects.select_for_update(), pk=pk)
    synchronize(tournament)
    if request.method != "GET":
        user = member(request)
        if request.method == "PATCH":
            if tournament.owner_id != user.pk:
                raise PermissionDenied("Sozlamalarni tashkilotchi o‘zgartiradi.")
            if tournament.status != "registration":
                raise ValidationError("Turnir boshlangan. Sozlamalar endi o‘zgarmaydi.")
            for key, value in settings(request.data, tournament).items():
                setattr(tournament, key, value)
        else:
            entry = tournament.entries.filter(user=user).first()
            if tournament.status not in ("registration", "active"):
                raise ValidationError("Bu turnir yakunlangan.")
            if request.method == "POST":
                lock_live_accounts([user.pk])
                require_live_play(user)
                if not can_join(tournament, entry):
                    raise ValidationError("Bu turnirga qo‘shilish vaqti tugagan.")
                if not entry and tournament.entries.count() >= tournament.max_players:
                    raise ValidationError("Turnir ro‘yxati to‘lgan.")
                if not entry:
                    TournamentEntry.objects.create(
                        tournament=tournament,
                        user=user,
                        rating=user.play_rating,
                        joined_round=tournament.current_round + 1 if tournament.current_round else 0,
                    )
                elif entry.withdrawn:
                    entry.withdrawn = False
                    entry.joined_round = tournament.current_round + 1 if tournament.current_round else 0
                    entry.save(update_fields=["withdrawn", "joined_round"])
            elif tournament.status == "registration":
                tournament.entries.filter(user=user).delete()
            elif entry and not entry.withdrawn:
                for game in tournament.games.select_for_update().filter(status="active").order_by("pk"):
                    if user.pk in (game.white_id, game.black_id):
                        finish(game, "0-1" if game.white_id == user.pk else "1-0", "withdrawal")
                        game.save()
                entry.withdrawn = True
                entry.save(update_fields=["withdrawn"])
        tournament.revision += 1
        tournament.save()
        synchronize(tournament)
    return Response(payload(tournament, request.user))


@api_view(["POST"])
@transaction.atomic
def advance(request, pk):
    user = member(request)
    tournament = get_object_or_404(Tournament.objects.select_for_update(), pk=pk)
    if tournament.owner_id != user.pk:
        raise PermissionDenied("Turlarni tashkilotchi boshqaradi.")
    synchronize(tournament)
    if tournament.status in ("finished", "cancelled"):
        return Response(payload(tournament, user))
    if (
        "expected_round" in request.data
        and integer(request.data["expected_round"]) != tournament.current_round
    ):
        return Response(payload(tournament, user))
    if tournament.games.filter(status="active").exists():
        raise ValidationError("Avval joriy turdagi barcha partiyalar yakunlansin.")
    if tournament.entries.filter(withdrawn=False).count() < 2:
        raise ValidationError("Boshlash uchun kamida ikki ishtirokchi kerak.")
    start_round(tournament)
    return Response(payload(tournament, user))


@api_view(["POST"])
@transaction.atomic
def cancel(request, pk):
    user = member(request)
    tournament = get_object_or_404(Tournament.objects.select_for_update(), pk=pk)
    if tournament.owner_id != user.pk:
        raise PermissionDenied("Turnirni tashkilotchi bekor qiladi.")
    synchronize(tournament)
    if tournament.status not in ("finished", "cancelled"):
        for game in tournament.games.select_for_update().filter(status="active").order_by("pk"):
            finish(game, "*", "tournament_cancelled")
            game.save()
        complete(tournament, "cancelled")
        tournament.status = "cancelled"
        tournament.save(update_fields=["status"])
    return Response(payload(tournament, user))


@api_view(["GET"])
def pgn(request, pk):
    tournament = get_object_or_404(Tournament, pk=pk)
    text = "\n\n".join(
        export_pgn(game)
        for game in tournament.games.select_related("white", "black", "tournament").order_by(
            "round", "created_at", "pk"
        )
    )
    response = HttpResponse(text, content_type="application/x-chess-pgn")
    response["Content-Disposition"] = f'attachment; filename="rokirovka-tournament-{tournament.pk}.pgn"'
    return response
