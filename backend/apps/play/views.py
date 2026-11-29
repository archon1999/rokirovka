import chess
from django.db import transaction
from django.db.models import Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from common.api import integer, member

from .engine import evaluate
from .fair_play import game_restricting_analysis
from .models import Game, MatchTicket
from .services import (
    create_game,
    expire_clock,
    export_pgn,
    find_match,
    game_action,
    game_payload,
    join_game,
    move_game,
    parse_pgn,
    set_premove,
)


class EngineThrottle(UserRateThrottle):
    scope = "engine"


@api_view(["GET", "POST"])
def games(request):
    user = member(request)
    if request.method == "POST":
        game = create_game(user, request.data)
        return Response(game_payload(game, user), status=201)
    items = (
        Game.objects.filter(Q(white=user) | Q(black=user))
        .select_related("white", "black")
        .order_by("-created_at")[:30]
    )
    return Response([game_payload(game, user) for game in items])


@api_view(["GET"])
@transaction.atomic
def detail(request, pk):
    game = get_object_or_404(
        Game.objects.select_for_update(of=("self",)).select_related("white", "black"), pk=pk
    )
    expire_clock(game)
    return Response(game_payload(game, request.user))


@api_view(["POST"])
@transaction.atomic
def join(request, pk):
    get_object_or_404(Game, pk=pk)
    user = member(request)
    return Response(game_payload(join_game(user, pk), user))


@api_view(["POST"])
@transaction.atomic
def move(request, pk):
    get_object_or_404(Game, pk=pk)
    user = member(request)
    game = move_game(user, pk, str(request.data.get("move", "")), request.data.get("revision"))
    return Response(game_payload(game, user))


@api_view(["POST"])
@transaction.atomic
def premove(request, pk):
    user = member(request)
    get_object_or_404(Game, pk=pk)
    ply = integer(request.data.get("ply"))
    if ply < 0 or "move" not in request.data:
        raise ValidationError("Doska holati va yurishni kiriting.")
    return Response(game_payload(set_premove(user, pk, request.data["move"], ply), user))


@api_view(["POST"])
@transaction.atomic
def action(request, pk):
    get_object_or_404(Game, pk=pk)
    user = member(request)
    return Response(game_payload(game_action(user, pk, request.data.get("action")), user))


@api_view(["GET"])
def pgn(request, pk):
    game = get_object_or_404(Game, pk=pk)
    response = HttpResponse(export_pgn(game), content_type="application/x-chess-pgn")
    response["Content-Disposition"] = f'attachment; filename="rokirovka-{game.id}.pgn"'
    return response


@api_view(["POST"])
@throttle_classes([EngineThrottle])
def analyze(request):
    if game_restricting_analysis(member(request)):
        raise ValidationError("Jonli partiyangiz tugagach Stockfish tahlili ochiladi.")
    try:
        board = chess.Board(str(request.data.get("fen", "")))
    except ValueError:
        raise ValidationError("Pozitsiya yozuvi noto‘g‘ri.")
    if not board.is_valid():
        raise ValidationError("Pozitsiya shaxmat qoidalariga mos emas.")
    return Response(
        {
            "fen": board.fen(),
            "lines": evaluate(board),
            "check": board.is_check(),
            "result": board.result() if board.is_game_over() else "*",
            "engine": "Stockfish",
        }
    )


@api_view(["POST"])
def import_pgn(request):
    return Response(parse_pgn(request.data.get("pgn")))


@api_view(["POST", "DELETE"])
def matchmaking(request):
    user = member(request)
    if request.method == "DELETE":
        MatchTicket.objects.filter(user=user).delete()
        return Response({"cancelled": True})
    game = find_match(user, request.data)
    return Response({"game": game_payload(game, user) if game else None, "waiting": game is None})
