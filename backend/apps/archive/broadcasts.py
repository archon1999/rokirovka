import json
import math
import re
from datetime import datetime, timezone
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import requests

LICHESS = "https://lichess.org"
BROADCAST_ID = re.compile(r"[A-Za-z0-9]{8}\Z")


def text(value, limit=240):
    return " ".join(value.split())[:limit] if isinstance(value, str) else ""


def https_url(value):
    if not isinstance(value, str) or len(value) > 700:
        return ""
    try:
        url = urlsplit(value)
        return value if url.scheme == "https" and url.hostname and not url.username else ""
    except ValueError:
        return ""


def parse_broadcast(item):
    tour = item["tour"]
    external_id = tour["id"]
    if not BROADCAST_ID.fullmatch(external_id) or not text(tour.get("name")):
        raise ValueError("Invalid broadcast identity")
    info = tour.get("info") or {}
    rounds = item.get("rounds") or ([item["round"]] if item.get("round") else [])
    try:
        local_zone = ZoneInfo(info.get("timeZone") or "UTC")
    except ZoneInfoNotFoundError:
        local_zone = timezone.utc
    timestamps = tour.get("dates") or [row.get("startsAt") for row in rounds]
    dates = [
        datetime.fromtimestamp(value / 1000, timezone.utc).astimezone(local_zone).date()
        for value in timestamps
        if type(value) is int and 946684800000 <= value <= 4102444800000
    ]
    if not dates:
        return None
    # A top-list item can contain just one round, even for a multi-round event.
    complete = bool(item.get("rounds")) and all(row.get("finished") for row in rounds)
    return external_id, {
        "start_date": min(dates),
        "end_date": max(dates),
        "details": {
            "title": text(tour["name"]),
            "group": text(item.get("group")),
            "kind": text(info.get("fideTC"), 20),
            "location": text(info.get("location"), 160),
            "format": text(info.get("format")),
            "time_control": text(info.get("tc")),
            "tier": tour.get("tier") if type(tour.get("tier")) is int else 0,
            "participants": text(info.get("players")),
            "website": https_url(info.get("website")),
            "standings_url": https_url(info.get("standings")),
            "source_url": f"{LICHESS}/broadcast/-/{external_id}",
            "complete": complete,
        },
    }


def parse_standings(rows):
    if not isinstance(rows, list) or len(rows) > 10000:
        raise ValueError("Invalid broadcast standings")
    result = []
    for row in rows:
        name = text(row.get("name"), 120)
        federation = text(row.get("fed"), 3).upper()
        rank = row.get("rank")
        score = row.get("score")
        played = row.get("played")
        fide_id = row.get("fideId")
        if not name:
            raise ValueError("Missing broadcast player name")
        if federation == "UZB" or (type(rank) is int and 1 <= rank <= 3):
            result.append({
                "name": name,
                "federation": federation,
                "fide_id": str(fide_id) if type(fide_id) is int and fide_id > 0 else "",
                "rank": rank if type(rank) is int and rank > 0 else None,
                "score": score if type(score) in (int, float) and math.isfinite(score) else None,
                "played": played if type(played) is int and played >= 0 else None,
            })
    return result


def fetch_broadcast(session, external_id):
    response = session.get(f"{LICHESS}/api/broadcast/{external_id}", timeout=20)
    response.raise_for_status()
    return response.json()


def fetch_broadcasts(session, include=()):
    top = session.get(f"{LICHESS}/api/broadcast/top", timeout=20)
    top.raise_for_status()
    groups = top.json()
    response = session.get(f"{LICHESS}/api/broadcast", params={"nb": 100}, timeout=25)
    response.raise_for_status()
    official = [json.loads(line) for line in response.text.splitlines() if line.strip()]
    if not official:
        raise ValueError("Official broadcast feed is empty")
    items = groups["active"] + groups["upcoming"] + groups["past"]["currentPageResults"]
    items.extend(official)
    items.extend(fetch_broadcast(session, external_id) for external_id in include)
    records = dict(record for item in items if (record := parse_broadcast(item)))
    if not records:
        raise ValueError("No dated broadcasts found")
    return records


def fetch_standings(session, external_id):
    response = session.get(
        f"{LICHESS}/broadcast/{external_id}/players",
        headers={"Accept": "application/json"},
        timeout=15,
    )
    response.raise_for_status()
    return parse_standings(response.json())


def broadcast_session():
    session = requests.Session()
    session.headers["User-Agent"] = "Rokirovka/1.0 (+https://rokirovka.uz/tournaments)"
    return session
