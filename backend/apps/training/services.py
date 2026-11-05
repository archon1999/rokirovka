import random
from datetime import timedelta

import chess
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.accounts.models import Account
from common.api import integer

from .models import Puzzle, PuzzleAttempt, TrainingRun

THEMES = {
    "all": "Aralash",
    "mateIn1": "Bir yurishda mot",
    "mateIn2": "Ikki yurishda mot",
    "fork": "Qo‘sh hujum",
    "pin": "Bog‘lash",
    "skewer": "Skewer",
    "endgame": "Endshpil",
    "discoveredAttack": "Ochilgan hujum",
    "hangingPiece": "Himoyasiz dona",
    "deflection": "Chalg‘itish",
    "promotion": "Piyodaning aylanishi",
}


def select_puzzles(user, mode, theme="", ids=None):
    puzzles = list(Puzzle.objects.all())
    if ids:
        allowed = set(ids)
        puzzles = [p for p in puzzles if p.id in allowed]
    if theme and theme != "all":
        puzzles = [p for p in puzzles if theme in p.themes]
    if mode == "review":
        wrong = set(PuzzleAttempt.objects.filter(user=user, solved=False).values_list("puzzle_id", flat=True))
        puzzles = [p for p in puzzles if p.id in wrong]
    if not puzzles:
        raise ValidationError("Bu bo‘limda hozircha mashq yo‘q. Boshqa mavzuni tanlang.")
    random.SystemRandom().shuffle(puzzles)
    if mode in ("storm", "streak", "race"):
        puzzles.sort(key=lambda p: p.rating // 200)
    else:
        puzzles.sort(key=lambda p: abs(p.rating - user.puzzle_rating))
        unseen = set(PuzzleAttempt.objects.filter(user=user).values_list("puzzle_id", flat=True))
        puzzles.sort(key=lambda p: p.id in unseen)
    return [p.id for p in puzzles[:250]]


def load_puzzle(run):
    if run.index >= len(run.puzzle_ids):
        run.finished = True
        return None
    puzzle = Puzzle.objects.get(pk=run.puzzle_ids[run.index])
    run.fen, run.line_index, run.puzzle_done = puzzle.fen, 0, False
    return puzzle


def puzzle_solution(puzzle):
    board = chess.Board(puzzle.fen)
    san = []
    for move in puzzle.moves:
        parsed = chess.Move.from_uci(move)
        san.append(board.san(parsed))
        board.push(parsed)
    return {
        "moves": puzzle.moves,
        "san": san,
        "fen": puzzle.fen,
        "explanation": puzzle.explanation,
        "source": puzzle.source,
        "source_url": puzzle.source_url,
    }


def run_payload(run):
    if run.expires_at and run.expires_at <= timezone.now() and not run.finished:
        run.finished = True
        run.save(update_fields=["finished"])
    index = min(run.index, len(run.puzzle_ids) - 1)
    puzzle = Puzzle.objects.filter(pk=run.puzzle_ids[index]).first() if run.puzzle_ids else None
    data = {
        "id": str(run.id),
        "mode": run.mode,
        "score": run.score,
        "mistakes": run.mistakes,
        "combo": run.combo,
        "finished": run.finished,
        "puzzle_done": run.puzzle_done,
        "expires_at": run.expires_at,
        "server_now": timezone.now(),
        "rating": Account.objects.get(pk=run.user_id).puzzle_rating,
        "position": index + 1,
        "total": len(run.puzzle_ids),
    }
    if run.room_id:
        data["starts_at"] = run.room.starts_at
        data["room_id"] = str(run.room_id)
        if not run.room.starts_at or run.room.starts_at > timezone.now():
            data["waiting"] = True
            return data
    if puzzle:
        data["last_move"] = (
            puzzle.moves[run.line_index - 1] if 0 < run.line_index <= len(puzzle.moves) else None
        )
        if data["last_move"]:
            previous = chess.Board(puzzle.fen)
            for move in puzzle.moves[: run.line_index]:
                previous.push_uci(move)
            if previous.fen() != run.fen:
                data["last_move"] = None
        data["puzzle"] = {
            "id": puzzle.id,
            "fen": run.fen,
            "rating": puzzle.rating,
            "color": "white" if chess.Board(puzzle.fen).turn else "black",
            "themes": puzzle.themes,
        }
        if run.puzzle_done or run.finished:
            if run.puzzle_done:
                data["correct"] = (
                    PuzzleAttempt.objects.filter(run=run, puzzle=puzzle)
                    .values_list("solved", flat=True)
                    .first()
                )
            data["solution"] = puzzle_solution(puzzle)
    if run.finished:
        attempts = {
            attempt.puzzle_id: attempt
            for attempt in PuzzleAttempt.objects.filter(run=run, user_id=run.user_id).select_related("puzzle")
        }
        data["results"] = [
            {
                "puzzle_id": puzzle_id,
                "position": position,
                "solved": attempts[puzzle_id].solved,
                "rating": attempts[puzzle_id].puzzle.rating,
                "rating_change": attempts[puzzle_id].rating_change,
                "solution": puzzle_solution(attempts[puzzle_id].puzzle),
            }
            for position, puzzle_id in enumerate(run.puzzle_ids, 1)
            if puzzle_id in attempts
        ]
    return data


@transaction.atomic
def start_run(user, mode, theme="", count=None, *, resume_daily=False):
    if mode not in ("practice", "storm", "streak", "daily", "review"):
        raise ValidationError("Mashq rejimi noto‘g‘ri.")
    if count is not None:
        count = integer(count)
        if mode not in ("practice", "review") or not 1 <= count <= 20:
            raise ValidationError("Qisqa mashq 1–20 ta vaziyatdan iborat bo‘lsin.")
    if mode == "daily":
        if resume_daily:
            Account.objects.select_for_update().get(pk=user.pk)
        today = timezone.localdate()
        if resume_daily:
            previous = (
                TrainingRun.objects.filter(
                    Q(finished=False) | Q(puzzle_done=True),
                    user=user,
                    mode="daily",
                    created_at__date=today,
                )
                .order_by("-created_at")
                .first()
            )
            if previous:
                return previous
        ordered = list(Puzzle.objects.order_by("key").values_list("id", flat=True))
        if not ordered:
            raise ValidationError("Bugungi masala hozircha mavjud emas.")
        ids = [ordered[today.toordinal() % len(ordered)]]
    else:
        ids = select_puzzles(user, mode, theme)[:count]
    run = TrainingRun(user=user, mode=mode, theme=theme, puzzle_ids=ids)
    if mode == "storm":
        run.expires_at = timezone.now() + timedelta(minutes=3)
    load_puzzle(run)
    run.save()
    return run


def finish_puzzle(run, puzzle, solved):
    rated = (
        run.mode == "practice"
        and not PuzzleAttempt.objects.filter(user_id=run.user_id, puzzle=puzzle, rated=True).exists()
    )
    delta = 0
    user = Account.objects.select_for_update().get(pk=run.user_id)
    if rated:
        expectation = 1 / (1 + 10 ** ((puzzle.rating - user.puzzle_rating) / 400))
        delta = round(24 * (int(solved) - expectation))
        user.puzzle_rating = max(100, user.puzzle_rating + delta)
        user.save(update_fields=["puzzle_rating"])
    PuzzleAttempt.objects.get_or_create(
        user=user, puzzle=puzzle, run=run, defaults={"solved": solved, "rated": rated, "rating_change": delta}
    )
    run.puzzle_done = True
    if solved:
        run.score += 1
    else:
        run.mistakes += 1
        run.combo = 0
        if run.mode == "storm":
            run.expires_at -= timedelta(seconds=10)
        if run.mode == "streak":
            run.finished = True
    if run.mode == "daily":
        run.finished = True


@transaction.atomic
def play_move(user, run_id, uci):
    run = TrainingRun.objects.select_for_update().get(pk=run_id, user=user)
    if run.finished or run.puzzle_done:
        raise ValidationError("Bu mashq yakunlangan. Keyingi mashqqa o‘ting.")
    if run.room_id and (not run.room.starts_at or timezone.now() < run.room.starts_at):
        raise ValidationError("Poyga boshlanishini kuting.")
    if run.expires_at and timezone.now() >= run.expires_at:
        run.finished = True
        run.save()
        return {**run_payload(run), "correct": False, "message": "Vaqt tugadi."}
    puzzle = Puzzle.objects.get(pk=run.puzzle_ids[run.index])
    board = chess.Board(run.fen)
    try:
        move = chess.Move.from_uci(uci)
    except ValueError:
        raise ValidationError("Yurish noto‘g‘ri.")
    if move not in board.legal_moves:
        raise ValidationError("Bu yurish qoidalarga mos emas.")
    board.push(move)
    correct = uci == puzzle.moves[run.line_index] or board.is_checkmate()
    if not correct:
        finish_puzzle(run, puzzle, False)
    else:
        run.line_index += 1
        if run.mode == "storm":
            run.combo += 1
            if run.combo in (5, 12, 20) or (run.combo >= 30 and run.combo % 10 == 0):
                bonus = {5: 3, 12: 5, 20: 7}.get(run.combo, 10)
                run.expires_at += timedelta(seconds=bonus)
        if run.line_index >= len(puzzle.moves) or board.is_checkmate():
            finish_puzzle(run, puzzle, True)
        else:
            board.push_uci(puzzle.moves[run.line_index])
            run.line_index += 1
        run.fen = board.fen()
    run.save()
    return {**run_payload(run), "correct": correct}
