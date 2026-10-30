"""Guided, private practice sessions with server-checked moves and resumable progress."""

from copy import deepcopy
from datetime import timedelta

import chess
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from common.api import integer, member

from .models import StudyLesson, StudySession


def lesson_summary(lesson, sessions=()):
    completed = [session for session in sessions if session.lesson_id == lesson.pk and session.finished]
    return {
        "slug": lesson.slug,
        "title": lesson.title,
        "summary": lesson.summary,
        "kind": lesson.kind,
        "topics": lesson.topics,
        "count": len(lesson.checkpoints),
        "minutes": max(3, len(lesson.checkpoints) * 2),
        "completed": bool(completed),
        "game_slug": lesson.game.slug if lesson.game_id else None,
        "source_url": lesson.source_url,
        "preview_fen": lesson.checkpoints[0]["fen"] if lesson.checkpoints else None,
        "url": f"/studies/{lesson.slug}",
    }


@api_view(["GET"])
def catalog(request):
    sessions = (
        list(StudySession.objects.filter(user=request.user, finished=True))
        if request.user.is_authenticated
        else []
    )
    return Response(
        [
            lesson_summary(lesson, sessions)
            for lesson in StudyLesson.objects.filter(is_published=True).select_related("game")
        ]
    )


def session_payload(session):
    done = session.finished
    checkpoint = session.checkpoints[session.index] if not done else None
    answer = session.answers[session.index] if not done else None
    current = None
    if checkpoint:
        current = {
            "fen": answer.get("after_fen", checkpoint["fen"]),
            "start_fen": checkpoint["fen"],
            "prompt": checkpoint["prompt"],
            "color": "white" if chess.Board(checkpoint["fen"]).turn else "black",
            "resolved": answer["resolved"],
            "correct": answer.get("correct"),
            "attempts": answer["attempts"],
            "hint_used": answer["hint"],
            "last_move": answer.get("move"),
        }
        if answer["hint"]:
            current["hint"] = checkpoint["hint"]
        if answer["resolved"]:
            current.update(
                {
                    "explanation": checkpoint["explanation"],
                    "solution": checkpoint["solution_san"],
                    "alternative": answer.get("move") not in (None, checkpoint["accepted"][0]),
                    "analysis_url": "/analysis?fen=" + checkpoint["fen"].replace(" ", "%20"),
                }
            )
    perfect = sum(
        answer.get("correct", False) and answer["attempts"] == 1 and not answer["hint"]
        for answer in session.answers
    )
    data = {
        "id": str(session.pk),
        "title": session.title,
        "index": session.index,
        "total": len(session.checkpoints),
        "finished": done,
        "current": current,
        "resolved": sum(answer["resolved"] for answer in session.answers),
        "independent": perfect,
        "review_due": session.review_due,
        "lesson_slug": session.lesson.slug if session.lesson_id else None,
        "source_game": str(session.source_game_id) if session.source_game_id else None,
        "kind": session.lesson.kind if session.lesson_id else "review",
    }
    if done:
        data["recap"] = [
            {
                "prompt": point["prompt"],
                "explanation": point["explanation"],
                "solution": point["solution_san"],
                "fen": point["fen"],
                "correct": answer.get("correct", False),
                "hint": answer["hint"],
            }
            for point, answer in zip(session.checkpoints, session.answers)
        ]
    return data


def create_session(user, title, checkpoints, lesson=None, source_game=None):
    return StudySession.objects.create(
        user=user,
        title=title,
        lesson=lesson,
        source_game=source_game,
        checkpoints=deepcopy(checkpoints),
        answers=[{"attempts": 0, "hint": False, "resolved": False} for _ in checkpoints],
    )


@api_view(["GET", "POST"])
def lesson_detail(request, slug):
    lesson = get_object_or_404(StudyLesson.objects.select_related("game"), slug=slug, is_published=True)
    if request.method == "GET":
        sessions = StudySession.objects.filter(user=request.user) if request.user.is_authenticated else ()
        return Response(lesson_summary(lesson, sessions))
    user = member(request)
    if not lesson.checkpoints:
        raise ValidationError("Bu darsga hali vaziyat qo‘shilmagan.")
    session = None
    if not request.data.get("restart"):
        session = (
            StudySession.objects.filter(user=user, lesson=lesson, finished=False)
            .order_by("-updated_at")
            .first()
        )
    if not session:
        session = create_session(user, lesson.title, lesson.checkpoints, lesson=lesson)
    return Response(session_payload(session))


@api_view(["GET", "POST"])
@transaction.atomic
def session_detail(request, pk):
    user = member(request)
    session = get_object_or_404(
        StudySession.objects.select_for_update(of=("self",)).select_related("lesson"), pk=pk, user=user
    )
    if request.method == "GET":
        return Response(session_payload(session))
    if session.finished:
        return Response(session_payload(session))
    if integer(request.data.get("index")) != session.index:
        raise ValidationError("Vaziyat yangilangan. Sahifani yangilab davom eting.")
    action = request.data.get("action")
    point, answer = session.checkpoints[session.index], session.answers[session.index]
    if action == "next":
        if not answer["resolved"]:
            raise ValidationError("Avval vaziyatni yeching yoki yechimni oching.")
        session.index += 1
        if session.index == len(session.checkpoints):
            session.finished = True
            session.review_due = timezone.now() + timedelta(days=1)
    elif action == "hint" and not answer["resolved"]:
        answer["hint"] = True
    elif action in ("move", "reveal") and not answer["resolved"]:
        board = chess.Board(point["fen"])
        uci = request.data.get("move") if action == "move" else point["accepted"][0]
        try:
            move = chess.Move.from_uci(str(uci))
            if move not in board.legal_moves:
                raise ValueError()
        except ValueError:
            raise ValidationError("Bu yurish vaziyatda qonuniy emas.")
        if action == "move":
            answer["attempts"] += 1
        if action == "reveal" or uci in point["accepted"]:
            board.push(move)
            answer.update(resolved=True, correct=action == "move", move=uci, after_fen=board.fen())
        else:
            session.save(update_fields=["answers", "updated_at"])
            return Response(
                {
                    **session_payload(session),
                    "message": "Boshqa davomni sinab ko‘ring. Raqibning eng kuchli javobini ham hisoblang.",
                }
            )
    else:
        raise ValidationError("Bu amalni hozir bajarib bo‘lmaydi.")
    session.save(update_fields=["answers", "index", "finished", "review_due", "updated_at"])
    return Response(session_payload(session))


@api_view(["POST"])
def play_position(request, pk):
    from apps.play.models import Game

    session = get_object_or_404(
        StudySession.objects.select_related("lesson"),
        pk=pk,
        user=member(request),
        finished=True,
        lesson__kind="endgame",
    )
    index = integer(request.data.get("index", 0))
    if not 0 <= index < len(session.checkpoints):
        raise ValidationError("Vaziyat raqami noto‘g‘ri.")
    board = chess.Board(session.checkpoints[index]["fen"])
    game = Game.objects.create(
        mode="computer",
        start_fen=board.fen(),
        fen=board.fen(),
        ai_level=3,
        white=request.user if board.turn else None,
        black=request.user if not board.turn else None,
        last_move_at=timezone.now(),
    )
    return Response({"url": f"/play/{game.pk}"}, status=201)
