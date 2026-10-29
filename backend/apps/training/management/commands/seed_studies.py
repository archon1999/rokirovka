import io
import json

import chess
import chess.pgn
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.archive.models import MasterGame
from apps.training.models import StudyLesson


class Command(BaseCommand):
    help = "Import original guided chess lessons, validating every accepted move."

    @transaction.atomic
    def handle(self, *args, **options):
        records = json.loads((settings.BASE_DIR.parent / "content/studies.json").read_text(encoding="utf-8"))
        slugs, validated = set(), []
        for record in records:
            if record["slug"] in slugs or record["kind"] not in ("master", "endgame"):
                raise ValueError("Invalid or duplicate study lesson.")
            slugs.add(record["slug"])
            if not 2 <= len(record["checkpoints"]) <= 8:
                raise ValueError("A guided lesson needs 2–8 checkpoints.")
            game = MasterGame.objects.get(slug=record["game_slug"]) if record.get("game_slug") else None
            points = []
            for point in record["checkpoints"]:
                board = chess.Board(point["fen"])
                if not board.is_valid() or board.is_game_over() or not point["accepted"]:
                    raise ValueError(f"Invalid study position: {record['slug']}")
                if not all(point.get(field) for field in ("prompt", "hint", "explanation")):
                    raise ValueError("Every checkpoint needs original teaching context.")
                for uci in point["accepted"]:
                    if chess.Move.from_uci(uci) not in board.legal_moves:
                        raise ValueError(f"Illegal accepted move: {record['slug']} {uci}")
                if game:
                    score = chess.pgn.read_game(io.StringIO(game.pgn))
                    replay = score.board()
                    for move in list(score.mainline_moves())[: point["ply"]]:
                        replay.push(move)
                    if replay.fen() != board.fen():
                        raise ValueError("Study position does not match its sourced game.")
                points.append({**point, "solution_san": board.san(chess.Move.from_uci(point["accepted"][0]))})
            validated.append((record, game, points))
        for order, (record, game, points) in enumerate(validated):
            StudyLesson.objects.update_or_create(
                slug=record["slug"],
                defaults={
                    "title": record["title"],
                    "summary": record["summary"],
                    "kind": record["kind"],
                    "topics": record["topics"],
                    "source_url": record.get("source_url", game.source_url if game else ""),
                    "game": game,
                    "checkpoints": points,
                    "order": order,
                },
            )
        self.stdout.write(self.style.SUCCESS(f"{len(validated)} guided lessons validated and imported."))
