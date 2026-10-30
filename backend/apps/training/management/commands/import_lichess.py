import csv
import io
import json

import chess
import requests
import zstandard
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.training.models import Puzzle


class Command(BaseCommand):
    help = "Stream a bounded selection from the official CC0 Lichess masala database; never download the entire archive."

    def add_arguments(self, parser):
        parser.add_argument("--limit", type=int, default=1500)
        parser.add_argument("--file", help="Import a local CSV or CSV.zst for repeatable offline runs.")

    def handle(self, *args, **options):
        limit = options["limit"]
        if not 1 <= limit <= 100000:
            raise CommandError("--limit must be between 1 and 100000")
        url = "https://database.lichess.org/lichess_db_puzzle.csv.zst"
        response = None
        if options.get("file"):
            raw = open(options["file"], "rb")
            compressed = options["file"].endswith(".zst")
        else:
            response = requests.get(url, stream=True, timeout=(20, 60))
            response.raise_for_status()
            raw = response.raw
            compressed = True
        stream = zstandard.ZstdDecompressor().stream_reader(raw) if compressed else raw
        reader = csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8"))
        count, seen, records = 0, set(), []
        try:
            for row in reader:
                rating = int(row["Rating"])
                if not 400 <= rating <= 2400 or int(row["Popularity"]) < 50:
                    continue
                try:
                    board = chess.Board(row["FEN"])
                    line = row["Moves"].split()
                    if len(line) < 2 or len(line) % 2 != 0:
                        continue
                    board.push_uci(line[0])
                    fen = board.fen()
                    for move in line[1:]:
                        board.push_uci(move)
                    if not board.is_valid():
                        continue
                except (ValueError, IndexError):
                    continue
                fingerprint = (fen.split(" 0 ")[0], tuple(line[1:]))
                if fingerprint in seen:
                    continue
                seen.add(fingerprint)
                themes = row["Themes"].split()
                records.append(
                    Puzzle(
                        key=f"lichess-{row['PuzzleId']}",
                        fen=fen,
                        moves=line[1:],
                        rating=rating,
                        themes=themes,
                        popularity=int(row["Popularity"]),
                        source="lichess-cc0",
                        source_url=row["GameUrl"],
                        explanation="Yechimdagi yurishlarni doskada qayta ko‘ring. Shax, dona olish va raqibning eng kuchli javobiga e’tibor bering.",
                    )
                )
                count += 1
                if count >= limit:
                    break
        finally:
            stream.close()
            if response is not None:
                response.close()
        with transaction.atomic():
            Puzzle.objects.bulk_create(
                records,
                update_conflicts=True,
                unique_fields=["key"],
                update_fields=[
                    "fen",
                    "moves",
                    "rating",
                    "themes",
                    "popularity",
                    "source",
                    "source_url",
                    "explanation",
                ],
            )
        manifest = {
            "source": url,
            "license": "CC0-1.0",
            "imported_at": timezone.now().isoformat(),
            "count": count,
            "selection": "400 <= rating <= 2400; popularity >= 50; legal line; bounded streamed prefix",
            "format": "First source move is the opponent move and is applied before storing the playable position.",
        }
        path = settings.BASE_DIR.parent / "content" / "puzzles-import.json"
        path.parent.mkdir(exist_ok=True)
        path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        self.stdout.write(
            self.style.SUCCESS(f"Imported {count} validated CC0 puzzles. Total: {Puzzle.objects.count()}")
        )
