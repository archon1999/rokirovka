import html
import json
import re
from datetime import date

import requests
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.archive.models import Player, RatingSnapshot

MONTHS = {
    name: i + 1
    for i, name in enumerate(
        ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    )
}


def parse_history(text):
    result = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", text, re.S):
        cells = [
            html.unescape(re.sub("<[^>]+>", " ", cell)).strip()
            for cell in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        ]
        if not cells or not re.fullmatch(r"\d{4}-[A-Z][a-z]{2}", cells[0]) or len(cells) < 7:
            continue
        year, month = cells[0].split("-")
        values = [int(cells[i]) if cells[i].isdigit() and int(cells[i]) > 0 else None for i in (1, 3, 5)]
        result.append((date(int(year), MONTHS[month], 1), values))
    return result


class Command(BaseCommand):
    help = (
        "Fetch official monthly FIDE history for the curated players. No estimated live ratings are stored."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--export", action="store_true", help="Write the import manifest to content/fide-import.json"
        )

    def handle(self, *args, **options):
        manifest, updates = [], []
        for player in Player.objects.all():
            url = f"https://ratings.fide.com/profile/{player.fide_id}"
            try:
                response = requests.get(
                    url,
                    headers={"User-Agent": "Rokirovka/1.0 (weekly public FIDE rating history sync)"},
                    timeout=(5, 30),
                )
                response.raise_for_status()
            except requests.RequestException as error:
                raise CommandError(
                    f"FIDE history unavailable for {player.name}; ratings retained."
                ) from error
            history = parse_history(response.text)
            if not history:
                raise CommandError(f"No rating rows found for {player.name}; schema may have changed.")
            history.sort(key=lambda row: row[0], reverse=True)
            updates.append((player, url, history[:24]))
            manifest.append(
                {
                    "player": player.slug,
                    "fide_id": player.fide_id,
                    "source": url,
                    "latest_period": str(history[0][0]),
                }
            )
        with transaction.atomic():
            for player, url, history in updates:
                for period, (standard, rapid, blitz) in history:
                    RatingSnapshot.objects.update_or_create(
                        player=player,
                        period=period,
                        defaults={"standard": standard, "rapid": rapid, "blitz": blitz, "source_url": url},
                    )
        for player, _, history in updates:
            self.stdout.write(
                f"{player.name}: {history[0][0]} verified; {min(24, len(history))} monthly records."
            )
        if options["export"]:
            path = settings.BASE_DIR.parent / "content" / "fide-import.json"
            path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
