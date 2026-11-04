from datetime import date, datetime, timedelta, timezone as utc
from unittest.mock import patch

import requests
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from django.utils import timezone

from .broadcasts import parse_broadcast, parse_standings
from .models import TournamentBroadcast
from .views import calendar_status


class WorldTournamentTests(TestCase):
    def test_event_dates_use_venue_time_and_top_list_round_is_not_final(self):
        timestamp = int(datetime(2026, 11, 4, 23, tzinfo=utc.utc).timestamp() * 1000)
        _, data = parse_broadcast({
            "tour": {"id": "Abcd1234", "name": "Test event", "dates": [timestamp],
                     "info": {"timeZone": "Asia/Tashkent", "website": "javascript:alert(1)"}},
            "round": {"finished": True},
        })
        self.assertEqual(data["start_date"], date(2026, 11, 5))
        self.assertEqual(data["details"]["website"], "")
        self.assertFalse(data["details"]["complete"])
        self.assertEqual(calendar_status(date(2026, 11, 5), date(2026, 11, 5), date(2026, 11, 5)), "ongoing")

    def test_uzbek_standings_include_players_outside_the_podium(self):
        rows = parse_standings([
            {"name": "Winner", "rank": 1, "fed": "KAZ", "score": 7},
            {"name": "Uzbek player", "rank": 16, "fed": "UZB", "score": 4.5, "played": 9},
            {"name": "Another player", "rank": 18, "fed": "IND"},
        ])
        self.assertEqual([(row["federation"], row["rank"]) for row in rows], [("KAZ", 1), ("UZB", 16)])
        self.assertEqual(rows[1]["score"], 4.5)

    @patch("apps.archive.views.official_calendar")
    def test_calendar_event_keeps_featured_status_when_broadcast_becomes_available(self, calendar):
        start = timezone.localdate() + timedelta(days=3)
        starts_at = datetime.combine(start, datetime.min.time(), utc.utc)
        external_id, fields = parse_broadcast({
            "tour": {
                "id": "Master01",
                "name": "Official Masters",
                "tier": 3,
                "dates": [int(starts_at.timestamp() * 1000)],
                "info": {"location": "Tashkent"},
            },
        })
        TournamentBroadcast.objects.create(external_id=external_id, **fields)
        calendar.return_value = [{
            "id": "official-masters",
            "match": "official masters",
            "start_date": start.isoformat(),
            "end_date": start.isoformat(),
        }]
        events = self.client.get("/api/world-tournaments/").json()["events"]
        self.assertEqual([event["id"] for event in events], ["lichess-Master01"])
        self.assertTrue(events[0]["featured"])
        self.assertTrue(events[0]["host_uzbekistan"])

    @patch("apps.archive.management.commands.sync_world_tournaments.fetch_standings")
    @patch("apps.archive.management.commands.sync_world_tournaments.fetch_broadcasts")
    def test_sync_updates_metadata_and_preserves_last_standings_on_feed_error(self, fetch, standings):
        today = timezone.localdate()
        first = today - timedelta(days=2)
        _, fields = parse_broadcast({
            "tour": {"id": "Abcd1234", "name": "New event name",
                     "dates": [int(datetime.combine(first, datetime.min.time(), utc.utc).timestamp() * 1000)]},
        })
        existing = TournamentBroadcast.objects.create(
            external_id="Abcd1234", **fields,
            standings=parse_standings([{"name": "Local player", "fed": "UZB", "rank": 4, "score": 3}]),
        )
        fetch.return_value = {"Abcd1234": {**fields, "details": {**fields["details"], "title": "Updated name"}}}
        standings.side_effect = requests.Timeout("standings unavailable")
        call_command("sync_world_tournaments", verbosity=0)
        existing.refresh_from_db()
        self.assertEqual(existing.details["title"], "Updated name")
        self.assertEqual(existing.standings[0]["name"], "Local player")
        response = self.client.get("/api/world-tournaments/").json()
        event = next(row for row in response["events"] if row["id"] == "lichess-Abcd1234")
        self.assertEqual(event["status"], "finished")
        self.assertEqual(event["results"][0]["score"], 3)
        fetch.side_effect = requests.Timeout("catalog unavailable")
        with self.assertRaises(CommandError):
            call_command("sync_world_tournaments", verbosity=0)
        self.assertEqual(TournamentBroadcast.objects.count(), 1)
