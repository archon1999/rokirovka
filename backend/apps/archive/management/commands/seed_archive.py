import io
import json
from datetime import date, timedelta

import chess.pgn
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils.dateparse import parse_datetime

from apps.archive.competitions import link_competition_games, seed_competitions
from apps.archive.master_games import seed_master_games
from apps.archive.models import Event, MasterGame, Player, RatingSnapshot, WorldRatingList
from apps.archive.profiles import seed_additional_profiles

PLAYERS = [
    (
        "abdusattorov",
        "14204118",
        "Nodirbek Abdusattorov",
        "GM",
        2004,
        "#b9d69e",
        "O‘zbekiston terma jamoasi yetakchilaridan biri. 2022-yil Chennai va 2026-yil Samarqand Olimpiadalarida jamoaviy oltin medal sohibi.",
    ),
    (
        "sindarov",
        "14205483",
        "Javohir Sindarov",
        "GM",
        2005,
        "#d9bd91",
        "2026-yilgi klassik shaxmat jahon chempioni. FIDE Jahon kubogi va Nomzodlar turniri g‘olibi.",
    ),
    (
        "yakubboev",
        "14203987",
        "Nodirbek Yoqubboyev",
        "GM",
        2002,
        "#a6c5d6",
        "O‘zbekiston grossmeysteri. 2025-yilgi FIDE Jahon kubogida kuchli to‘rtlikka kirgan. Ismi FIDE bazasida Yakubboev shaklida yoziladi.",
    ),
    (
        "vokhidov",
        "14204223",
        "Shamsiddin Vohidov",
        "GM",
        2002,
        "#c8b7de",
        "O‘zbekiston grossmeysteri. Rasmiy xalqaro profili Vokhidov, Shamsiddin nomi bilan yuritiladi.",
    ),
    (
        "khamdamova",
        "14210444",
        "Afruza Hamdamova",
        "WGM",
        2009,
        "#e0b7c1",
        "O‘zbekistonning yosh shaxmatchisi, ayollar grossmeysteri. Rasmiy reyting tarixi klassik, rapid va blits yo‘nalishlarida ko‘rsatiladi.",
    ),
    (
        "kasimdzhanov",
        "14200244",
        "Rustam Qosimjonov",
        "GM",
        1979,
        "#a8c5b5",
        "O‘zbekistonning tajribali grossmeysteri. Rasmiy xalqaro profili Kasimdzhanov, Rustam nomi bilan yuritiladi.",
    ),
]


class Command(BaseCommand):
    help = "Import curated, sourced Uzbekistan chess profiles and competition archive without changing user data."

    def add_arguments(self, parser):
        scope = parser.add_mutually_exclusive_group()
        scope.add_argument(
            "--events-only",
            action="store_true",
            help="Update competition content without changing profiles, ratings or game scores.",
        )
        scope.add_argument(
            "--skip-ratings",
            action="store_true",
            help="Update profiles, competitions and games without loading bundled rating snapshots.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        content_dir = settings.BASE_DIR.parent / "content"
        if options.get("events_only"):
            players = {player.slug: player for player in Player.objects.all()}
            events = seed_competitions(content_dir / "events.json", players)
            link_competition_games(content_dir / "master-games.json", events)
            self.stdout.write(self.style.SUCCESS(f"{len(events)} sourced competitions updated."))
            return
        players, events = {}, {}
        details_path = settings.BASE_DIR.parent / "content" / "player-profiles.json"
        profiles = json.loads(details_path.read_text(encoding="utf-8")) if details_path.exists() else {}
        for i, (slug, fide_id, name, title, born, color, bio) in enumerate(PLAYERS):
            players[slug], _ = Player.objects.update_or_create(
                slug=slug,
                defaults={
                    "fide_id": fide_id,
                    "name": name,
                    "title": title,
                    "born": born,
                    "color": color,
                    "bio": bio,
                    "details": profiles.get(fide_id, {}),
                    "order": i,
                },
            )
        players.update(seed_additional_profiles(content_dir / "additional-players.json"))
        events = seed_competitions(content_dir / "events.json", players)
        pgn_path = settings.BASE_DIR.parent / "content" / "candidates-2026-round14.pgn"
        if pgn_path.exists():
            stream = io.StringIO(pgn_path.read_text(encoding="utf-8"))
            while (game := chess.pgn.read_game(stream)) is not None:
                if game.errors:
                    raise ValueError("Invalid broadcast PGN.")
                fide_ids = {game.headers.get("WhiteFideId"), game.headers.get("BlackFideId")}
                matched = [p for p in players.values() if p.fide_id in fide_ids]
                if not matched:
                    continue
                clean = chess.pgn.Game.from_board(game.end().board())
                clean.headers.update(
                    {
                        key: value
                        for key, value in game.headers.items()
                        if key
                        in ["Event", "Site", "White", "Black", "Result", "Round", "WhiteElo", "BlackElo"]
                    }
                )
                # Broadcast Date headers conflict with the Round 14 schedule. Retain
                # the untouched source PGN and use the verified playing date here.
                clean.headers["Date"] = "2026.04.15"
                obj, _ = MasterGame.objects.update_or_create(
                    slug="sindarov-wei-yi-candidates-2026-r14",
                    defaults={
                        "white": game.headers["White"],
                        "black": game.headers["Black"],
                        "event": events["candidates-2026"],
                        "date": date(2026, 4, 15),
                        "year": 2026,
                        "result": game.headers["Result"],
                        "pgn": str(clean),
                        "summary": "Nomzodlar turnirining so‘nggi turidagi partiya. Yurishlarni doskada qayta ko‘rib, o‘zingizning nomzodlaringiz bilan solishtiring.",
                        "source_url": game.headers.get(
                            "GameURL",
                            "https://lichess.org/broadcast/fide-candidates-2026-open/round-14/oBkeHnpi",
                        ),
                        "details": {
                            "title": "Nomzodlar turnirining so‘nggi turi",
                            "event_name": "FIDE Nomzodlar turniri 2026",
                            "topics": ["strategy"],
                            "speed": "classical",
                            "source_label": "Lichess · partiya translyatsiyasi",
                            "source_note": "Translyatsiyadagi sana 14-tur jadvali bilan tekshirilib, 2026-yil 15-aprelga tuzatildi.",
                            "order": 99,
                        },
                    },
                )
                obj.players.set(matched)
        collection_path = settings.BASE_DIR.parent / "content" / "master-games.json"
        if collection_path.exists():
            seed_master_games(collection_path, players, events)
        rating_path = settings.BASE_DIR.parent / "content" / "fide-ratings.json"
        if not options["skip_ratings"] and rating_path.exists():
            by_fide = {p.fide_id: p for p in players.values()}
            for record in json.loads(rating_path.read_text(encoding="utf-8")):
                row = dict(record)
                player = by_fide.get(row.pop("player__fide_id"))
                if player:
                    period = row.pop("period")
                    RatingSnapshot.objects.update_or_create(player=player, period=period, defaults=row)
        world_path = settings.BASE_DIR.parent / "content" / "world-ratings.json"
        if not options["skip_ratings"] and world_path.exists():
            for record in json.loads(world_path.read_text(encoding="utf-8")):
                checked = parse_datetime(record["checked_at"])
                WorldRatingList.objects.get_or_create(
                    discipline=record["discipline"],
                    category=record["category"],
                    defaults={
                        "period": record["period"],
                        "rows": record["players"],
                        "checked_at": checked,
                        "next_refresh_at": checked + timedelta(minutes=15),
                    },
                )
        self.stdout.write(
            self.style.SUCCESS(
                f"{Player.objects.count()} players, {Event.objects.count()} sourced events, {MasterGame.objects.count()} replayable games."
            )
        )
