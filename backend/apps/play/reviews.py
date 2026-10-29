"""Bounded Stockfish review of a participant's finished game."""

import hashlib
import json
import threading

import chess
import chess.engine
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.training.models import GameReview, StudySession
from apps.training.studies import create_session, session_payload
from common.api import member

from .engine import EngineUnavailable, engine
from .models import Game
from .views import EngineThrottle

_review_lock = threading.BoundedSemaphore(1)
MAX_POSITIONS = 80


def owned_game(user, pk):
    game = get_object_or_404(Game.objects.filter(Q(white=user) | Q(black=user)), pk=pk)
    if game.status != "finished" or game.result == "*":
        raise ValidationError("Partiya yakunlangach xatolarni ko‘rib chiqish mumkin.")
    return game


def signature(game):
    return hashlib.sha256(json.dumps([game.start_fen, game.moves]).encode()).hexdigest()


def review_payload(review):
    return {
        "ready": True,
        "game": str(review.game_id),
        "analysed": review.analysed_positions,
        "total": review.total_positions,
        "created_at": review.created_at,
        "items": [
            {key: value for key, value in item.items() if key not in ("accepted",)} for item in review.items
        ],
        "engine": "Stockfish · qisqa tahlil",
    }


def build_review(game, user):
    board = chess.Board(game.start_fen)
    color = chess.WHITE if game.white_id == user.pk else chess.BLACK
    positions = []
    for ply, uci in enumerate(game.moves):
        move = chess.Move.from_uci(uci)
        if move not in board.legal_moves:
            raise ValidationError("Partiya yozuvida noqonuniy yurish bor.")
        if board.turn == color or game.mode == "local":
            positions.append((ply, board.copy(), move))
        board.push(move)
    total = len(positions)
    if total > MAX_POSITIONS:
        positions = [positions[round(i * (total - 1) / (MAX_POSITIONS - 1))] for i in range(MAX_POSITIONS)]
    candidates = []
    with engine() as process:
        for ply, board, played in positions:
            lines = process.analyse(board, chess.engine.Limit(nodes=16000), multipv=3)
            best_score = lines[0]["score"].pov(board.turn)
            best = best_score.score(mate_score=10000)
            allowed = [
                line["pv"][0].uci()
                for line in lines
                if line.get("pv") and best - line["score"].pov(board.turn).score(mate_score=10000) <= 35
            ]
            if played.uci() in allowed:
                continue
            actual = process.analyse(board, chess.engine.Limit(nodes=16000), root_moves=[played])
            after_score = actual["score"].pov(board.turn)
            after = after_score.score(mate_score=10000)
            loss = max(0, best - after)
            if loss < 100 or (best < -600 and after < -600) or (best > 600 and after > 600):
                continue
            solution = lines[0]["pv"][0]
            continuation, trial = [], board.copy()
            for move in lines[0]["pv"][:5]:
                continuation.append(trial.san(move))
                trial.push(move)
            explanation = f"Partiyada {board.san(played)} o‘ynaldi. {board.san(solution)} bilan vaziyatni yaxshiroq saqlash mumkin edi. Davomni solishtiring: {' '.join(continuation)}."
            candidates.append(
                {
                    "ply": ply,
                    "fen": board.fen(),
                    "played": board.san(played),
                    "played_uci": played.uci(),
                    "solution_san": board.san(solution),
                    "accepted": allowed,
                    "loss": round(loss / 100, 2),
                    "best_mate": best_score.mate(),
                    "played_mate": after_score.mate(),
                    "prompt": f"{board.fullmove_number}-yurish: kuchliroq davomni toping.",
                    "hint": "Avval shoh berishlar, olishlar va himoyasiz donalarni tekshiring.",
                    "explanation": explanation,
                    "line": continuation,
                }
            )
    return sorted(candidates, key=lambda item: item["loss"], reverse=True)[:3], len(positions), total


@api_view(["GET", "POST"])
@throttle_classes([EngineThrottle])
def review_game(request, pk):
    user = member(request)
    game = owned_game(user, pk)
    cached = GameReview.objects.filter(game=game, user=user, signature=signature(game)).first()
    if cached:
        return Response(review_payload(cached))
    if request.method == "GET":
        return Response({"ready": False, "game": str(game.pk), "moves": len(game.moves)})
    if not _review_lock.acquire(blocking=False):
        raise EngineUnavailable("Boshqa partiya tahlil qilinmoqda. Bir ozdan keyin qayta urining.")
    try:
        items, analysed, total = build_review(game, user)
        review, _ = GameReview.objects.update_or_create(
            game=game,
            user=user,
            defaults={
                "signature": signature(game),
                "items": items,
                "analysed_positions": analysed,
                "total_positions": total,
            },
        )
    finally:
        _review_lock.release()
    return Response(review_payload(review))


@api_view(["POST"])
def practice_review(request, pk):
    user = member(request)
    game = owned_game(user, pk)
    review = get_object_or_404(GameReview, game=game, user=user, signature=signature(game))
    if not review.items:
        raise ValidationError("Qisqa tahlilda mashq uchun yetarli katta xato topilmadi.")
    session = (
        StudySession.objects.filter(user=user, source_game=game, finished=False)
        .order_by("-created_at")
        .first()
    )
    if not session:
        session = create_session(
            user,
            "Partiyamdagi muhim vaziyatlar",
            sorted(review.items, key=lambda point: point["ply"]),
            source_game=game,
        )
    return Response(session_payload(session))
