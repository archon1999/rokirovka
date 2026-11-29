from datetime import timedelta

import chess
import chess.engine
from django.db import transaction
from django.db.models import Count, Exists, F, Max, Min, OuterRef, Q
from django.utils import timezone

from .models import FairPlayReview, FairPlaySample, Game

LIVE_MODES = ("friend", "rated", "tournament")
REVIEW_WINDOW = timedelta(days=30)


def game_restricting_analysis(user):
    if not user.is_authenticated:
        return None
    now = timezone.now()
    games = (
        Game.objects.filter(
            Q(white=user) | Q(black=user),
            mode__in=LIVE_MODES,
            status="active",
        )
        .only("id", "fen", "mode", "last_move_at", "white_ms", "black_ms")
        .order_by("-created_at")
    )
    for game in games:
        if game.last_move_at:
            # An abandoned game's timeout may not have been materialized by a poll yet.
            _, turn, _, _, _, fullmove = game.fen.split()
            remaining = game.white_ms if turn == "w" else game.black_ms
            if game.mode == "tournament" and fullmove == "1":
                remaining = min(remaining, 60000)
            if now >= game.last_move_at + timedelta(milliseconds=remaining):
                continue
        return game.pk
    return None


def sample_move(game, board, move, received_at):
    ply = len(game.moves) + 1
    if game.mode not in LIVE_MODES or not 13 <= ply <= 100:
        return
    if board.is_check() or board.legal_moves.count() < 5 or len(board.piece_map()) <= 6:
        return
    if board.move_stack and board.is_capture(move) and board.peek().to_square == move.to_square:
        return
    think_ms = None
    if game.mode in ("rated", "tournament") and game.initial_ms >= 180000 and game.last_move_at and ply >= 23:
        elapsed = int((received_at - game.last_move_at).total_seconds() * 1000)
        clock = game.white_ms if board.turn else game.black_ms
        if 0 <= elapsed <= clock - 30000:
            think_ms = elapsed
    FairPlaySample.objects.create(
        game=game, ply=ply, white=board.turn, fen=board.fen(), move=move.uci(), think_ms=think_ms
    )


def classify_sample(sample, process, nodes=24000):
    board = chess.Board(sample.fen)
    lines = process.analyse(board, chess.engine.Limit(nodes=nodes), multipv=2)
    if len(lines) < 2 or not lines[0].get("pv"):
        return "skip"
    best, second = (line["score"].pov(board.turn).score() for line in lines[:2])
    # Ignore mates, decided games, interchangeable choices and obvious only moves.
    if best is None or second is None or abs(best) > 400 or not 30 <= best - second <= 180:
        return "skip"
    return "match" if lines[0]["pv"][0].uci() == sample.move else "other"


@transaction.atomic
def score_next_sample(process):
    sample = (
        FairPlaySample.objects.select_for_update(skip_locked=True)
        .filter(outcome="pending")
        .order_by("pk")
        .first()
    )
    if not sample:
        return False
    sample.outcome = classify_sample(sample, process)
    sample.save(update_fields=["outcome"])
    return True


def review_candidates():
    reviewed = FairPlayReview.objects.filter(game_id=OuterRef("game_id"), white=OuterRef("white"))
    return (
        FairPlaySample.objects.filter(
            created_at__gte=timezone.now() - REVIEW_WINDOW, outcome__in=["match", "other"]
        )
        .filter(~Exists(reviewed))
        .values("game_id", "white")
        .annotate(
            checked=Count("pk"),
            matched=Count("pk", filter=Q(outcome="match")),
            first_match=Min("ply", filter=Q(outcome="match")),
            updated=Max("created_at"),
        )
        .filter(checked__gte=10, matched__gte=F("checked") * 0.9)
        .order_by("-updated")
    )
