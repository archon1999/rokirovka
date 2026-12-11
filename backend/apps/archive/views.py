import json
import re
from datetime import date, timedelta
from functools import lru_cache

from django.conf import settings
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from apps.play.services import parse_pgn

from .master_games import TOPICS
from .models import Event, MasterGame, Player, Season, TournamentBroadcast
from .ratings import REFRESH_SECONDS, get_rating_list, source_url


def player_data(player):
    rating = max(player.ratings.all(), key=lambda item: item.period, default=None)
    return {
        "slug": player.slug,
        "name": player.name,
        "title": player.title,
        "born": player.born,
        "bio": player.bio,
        "details": player.details,
        "color": player.color,
        "fide_id": player.fide_id,
        "fide_url": f"https://ratings.fide.com/profile/{player.fide_id}",
        "rating": {
            "period": rating.period,
            "standard": rating.standard,
            "rapid": rating.rapid,
            "blitz": rating.blitz,
            "source_url": rating.source_url,
        }
        if rating
        else None,
    }


def event_data(event):
    return {
        "slug": event.slug,
        "title": event.title,
        "kind": event.kind,
        "location": event.location,
        "start_date": event.start_date,
        "end_date": event.end_date,
        "summary": event.summary,
        "source_url": event.source_url,
        "verification": event.verification,
        "checked_on": event.checked_on,
        "results": [
            {
                "name": r.player.name if r.player else r.team,
                "player_slug": r.player.slug if r.player else None,
                "rank": r.rank,
                "score": r.score,
                "award": r.award,
                "category": r.category,
                "source_url": r.source_url,
            }
            for r in event.results.all()
        ],
    }


@lru_cache(maxsize=1)
def official_calendar():
    path = settings.BASE_DIR.parent / "content" / "world-calendar.json"
    return json.loads(path.read_text(encoding="utf-8"))


def calendar_status(start, end, today, complete=False):
    if start > today:
        return "upcoming"
    return "finished" if complete or end < today else "ongoing"


def is_uzbekistan_location(location):
    return bool(re.search(
        r"\b(?:uzbekistan|o[‘’ʻʼ']?zbekiston|uzb|tashkent|toshkent|samarkand|samarqand)\b",
        location, re.I,
    ))


@api_view(["GET"])
def world_tournaments(request):
    today = timezone.localdate()
    broadcasts = list(TournamentBroadcast.objects.filter(end_date__gte=today - timedelta(days=120)))
    profiles = {
        player.fide_id: player
        for player in Player.objects.filter(is_listed=True)
    }
    entries = []
    for broadcast in broadcasts:
        details = broadcast.details
        results = []
        for row in broadcast.standings:
            profile = profiles.get(row["fide_id"]) if row["federation"] == "UZB" else None
            results.append({
                **row,
                "name": profile.name if profile else row["name"],
                "player_slug": profile.slug if profile else None,
            })
        entries.append({
            **details,
            "id": f"lichess-{broadcast.external_id}",
            "start_date": broadcast.start_date,
            "end_date": broadcast.end_date,
            "status": calendar_status(broadcast.start_date, broadcast.end_date, today, details["complete"]),
            "source": "lichess",
            "results": results,
            "standings_checked_at": broadcast.standings_checked_at,
            "host_uzbekistan": is_uzbekistan_location(details["location"]),
        })

    archived = {}
    for event in Event.objects.filter(end_date__lte=today).prefetch_related("results__player"):
        data = event_data(event)
        archived[event.slug] = {
            **data,
            "id": f"archive-{event.slug}",
            "archive_slug": event.slug,
            "status": "finished",
            "source": "archive",
            "host_uzbekistan": is_uzbekistan_location(event.location),
            "results": [{**row, "federation": "UZB"} for row in data["results"]],
        }

    def words(value):
        return " ".join(re.findall(r"\w+", value.casefold()))

    superseded = set()
    for item in official_calendar():
        start, end = date.fromisoformat(item["start_date"]), date.fromisoformat(item["end_date"])
        broadcast_ids = {f"lichess-{external_id}" for external_id in item.get("broadcast_ids", [])}
        match = words(item["match"])
        matching = [
            event for event in entries
            if event["source"] == "lichess"
            and (
                event["id"] in broadcast_ids
                or (
                    not broadcast_ids
                    and abs((event["start_date"] - start).days) <= 7
                    and match in words(event["group"] + " " + event["title"])
                )
            )
        ]
        if item["id"] in archived:
            # The organizer's final result supersedes provisional broadcast standings.
            archived[item["id"]].update(
                featured=True,
                website=item.get("website"),
                broadcasts=[
                    {"title": event["title"], "url": event["source_url"]}
                    for event in sorted(matching, key=lambda event: (event["start_date"], event["title"]))
                ],
            )
            superseded.update(event["id"] for event in matching)
        elif matching:
            for event in matching:
                event["featured"] = True
                event["uzbek_participants"] = item.get("uzbek_participants", [])
                event["host_uzbekistan"] |= item.get("host_uzbekistan", False)
                if len(matching) > 1:
                    event["group"] = item["title"]
        else:
            entries.append({
                **{key: value for key, value in item.items() if key not in ("match", "broadcast_ids")},
                "source": "calendar",
                "start_date": start,
                "end_date": end,
                "status": calendar_status(start, end, today, item.get("complete", False)),
                "results": [],
            })
    return Response({
        "checked_at": max((broadcast.checked_at for broadcast in broadcasts), default=None),
        "events": [event for event in entries if event["id"] not in superseded] + list(archived.values()),
    })


def game_data(game, include_moves=False):
    players = list(game.players.all())
    details = game.details
    study = getattr(game, "study_lesson", None)
    data = {
        "slug": game.slug,
        "white": game.white,
        "black": game.black,
        "date": game.date,
        "year": game.year or (game.date.year if game.date else None),
        "result": game.result,
        "summary": game.summary,
        "source_url": game.source_url,
        "event_title": details.get("event_name") or (game.event.title if game.event else ""),
        "event_slug": game.event.slug if game.event else None,
        "collection": "uzbek" if players else "world",
        "players": [{"slug": p.slug, "name": p.name} for p in players],
        "details": details,
        "study_slug": study.slug if study and study.is_published else None,
    }
    if include_moves:
        data.update(parse_pgn(game.pgn))
        data["pgn"] = game.pgn
    return data


@api_view(["GET"])
def overview(request):
    return Response(
        {
            "players": [
                player_data(p) for p in Player.objects.filter(is_listed=True).prefetch_related("ratings")
            ],
            "seasons": [
                {
                    "slug": s.slug,
                    "title": s.title,
                    "year": s.year,
                    "description": s.description,
                    "events": [event_data(e) for e in s.events.all()],
                }
                for s in Season.objects.prefetch_related("events__results__player")
            ],
            "games": [
                game_data(g)
                for g in MasterGame.objects.filter(players__isnull=False)
                .distinct()
                .select_related("event", "study_lesson")
                .prefetch_related("players")
                .order_by("-year", "-date")[:6]
            ],
            "game_count": MasterGame.objects.filter(players__isnull=False).distinct().count(),
        }
    )


@api_view(["GET"])
def player_detail(request, slug):
    player = get_object_or_404(Player.objects.prefetch_related("ratings"), slug=slug)
    data = player_data(player)
    data["history"] = list(player.ratings.values("period", "standard", "rapid", "blitz", "source_url"))
    data["results"] = [
        {
            "event": r.event.title,
            "event_slug": r.event.slug,
            "date": r.event.end_date,
            "rank": r.rank,
            "score": r.score,
            "award": r.award,
            "category": r.category,
            "source_url": r.source_url,
        }
        for r in player.results.select_related("event").order_by("-event__end_date", "category", "rank")
    ]
    data["games"] = [
        game_data(g)
        for g in player.games.select_related("event", "study_lesson")
        .prefetch_related("players")
        .order_by("-year", "-date")
    ]
    return Response(data)


@api_view(["GET"])
def event_detail(request, slug):
    event = get_object_or_404(
        Event.objects.prefetch_related(
            "results__player", "games__event", "games__players", "games__study_lesson"
        ),
        slug=slug,
    )
    return Response({**event_data(event), "games": [game_data(g) for g in event.games.all()]})


@api_view(["GET"])
def master_game(request, slug):
    return Response(
        game_data(
            get_object_or_404(
                MasterGame.objects.select_related("event", "study_lesson").prefetch_related("players"),
                slug=slug,
            ),
            True,
        )
    )


@api_view(["GET"])
def master_games(request):
    games = MasterGame.objects.select_related("event", "study_lesson").prefetch_related("players")
    ordered = sorted(games, key=lambda g: (g.details.get("order", 1000), g.slug))
    return Response(
        {
            "games": [game_data(g) for g in ordered],
            "collections": json.loads(
                (settings.BASE_DIR.parent / "content/game-collections.json").read_text(encoding="utf-8")
            ),
            "players": [
                {"slug": p.slug, "name": p.name}
                for p in Player.objects.filter(games__isnull=False).distinct()
            ],
            "topics": [{"slug": slug, "title": title} for slug, title in TOPICS.items()],
        }
    )


@api_view(["GET"])
def world_ratings(request):
    discipline = request.query_params.get("discipline", "standard")
    category = request.query_params.get("category", "open")
    try:
        snapshot = get_rating_list(discipline, category)
    except ValueError as error:
        return Response({"detail": str(error)}, status=400)
    if not snapshot.rows:
        return Response(
            {"detail": "FIDE reytingini yuklab bo‘lmadi. Birozdan keyin qayta urinib ko‘ring."}, status=503
        )
    return Response(
        {
            "discipline": discipline,
            "category": category,
            "period": snapshot.period,
            "checked_at": snapshot.checked_at,
            "next_refresh_at": snapshot.next_refresh_at,
            "stale": bool(snapshot.last_error)
            or not snapshot.checked_at
            or snapshot.checked_at < timezone.now() - timedelta(minutes=30),
            "refresh_interval_seconds": REFRESH_SECONDS,
            "source_url": source_url(discipline, category),
            "players": snapshot.rows,
            "profiles": {
                p.fide_id: {"slug": p.slug, "name": p.name, "photo": p.details.get("photo")}
                for p in Player.objects.all()
            },
        }
    )
