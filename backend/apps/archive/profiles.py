import json
from datetime import date

from django.db import transaction

from .models import Player, RatingSnapshot, Result


@transaction.atomic
def seed_additional_profiles(path):
    players = {}
    for record in json.loads(path.read_text(encoding="utf-8")):
        player, _ = Player.objects.update_or_create(
            slug=record["slug"],
            defaults={
                **{
                    key: record[key]
                    for key in ("fide_id", "name", "title", "born", "bio", "color", "order", "details")
                },
                "is_listed": record.get("is_listed", True),
            },
        )
        players[player.slug] = player
        for row in record["ratings"]:
            RatingSnapshot.objects.update_or_create(
                player=player,
                period=date.fromisoformat(row["period"]),
                defaults={key: row[key] for key in ("standard", "rapid", "blitz", "source_url")},
            )
        # Upgrade the existing named result in place, retaining its identity.
        Result.objects.filter(player__isnull=True, team=player.name).update(player=player, team="")
    return players
