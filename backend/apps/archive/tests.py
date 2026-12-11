from datetime import date, timedelta
from unittest.mock import patch

import requests
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from .management.commands.sync_fide import parse_history
from .models import Event, MasterGame, Player, WorldRatingList
from .ratings import parse_top_list


class ArchiveTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_archive", verbosity=0)

    def test_every_curated_result_links_to_primary_source(self):
        self.assertEqual(Player.objects.count(), 10)
        self.assertEqual(Player.objects.filter(is_listed=True).count(), 9)
        self.assertEqual(Event.objects.count(), 29)
        for event in Event.objects.prefetch_related("results"):
            self.assertLessEqual(event.start_date, event.end_date)
            self.assertTrue(event.source_url.startswith("https://"))
            for result in event.results.all():
                self.assertEqual(bool(result.player_id) + bool(result.team), 1)
                self.assertTrue(result.source_url)

    def test_public_archive_returns_real_profiles_and_replayable_game(self):
        data = self.client.get("/api/uzbekistan/").json()
        self.assertEqual(len(data["players"]), 9)
        self.assertEqual(data["players"][0]["fide_id"], "14204118")
        verified_lichess = {
            "14204118": "ChessWarrior04",
            "14205483": "SindarovGM",
            "14203987": "yackobaby",
            "14204223": "BMWHero",
            "14210444": "afruza_2009",
            "14200244": "Firuza",
        }
        for player in data["players"]:
            details = player["details"]
            if player["fide_id"] not in verified_lichess:
                self.assertEqual(details["source_url"], player["fide_url"])
                self.assertEqual(details["accounts"], [])
                self.assertTrue(details["highlights"])
                continue
            self.assertTrue(details["photo"]["url"].startswith("/players/"))
            self.assertEqual(details["photo"]["source_url"], player["fide_url"])
            self.assertTrue(details["highlights"])
            self.assertTrue(details["accounts"][0]["source_url"].startswith("https://www.chess.com/players/"))
            self.assertEqual(len(details["accounts"]), 2)
            lichess = next(account for account in details["accounts"] if account["platform"] == "Lichess")
            self.assertEqual(lichess["username"], verified_lichess[player["fide_id"]])
            self.assertEqual(lichess["url"], "https://lichess.org/@/" + lichess["username"])
            self.assertTrue(lichess["source_url"].startswith("https://"))
            self.assertEqual(details["lichess_fide_url"], "https://lichess.org/fide/" + player["fide_id"])
        game = MasterGame.objects.first()
        self.assertIsNotNone(game)
        response = self.client.get(f"/api/uzbekistan/games/{game.slug}/")
        self.assertEqual(response.status_code, 200)
        self.assertGreater(len(response.json()["moves"]), 20)

    def test_directory_replacement_preserves_the_original_result_identity(self):
        players = self.client.get("/api/uzbekistan/").json()["players"]
        self.assertIn("tokhirjonova", {player["slug"] for player in players})
        self.assertNotIn("nadirjanova", {player["slug"] for player in players})
        replacement = self.client.get("/api/uzbekistan/players/tokhirjonova/").json()
        self.assertEqual(replacement["fide_id"], "14203626")
        self.assertEqual(replacement["details"]["official_name"], "Tokhirjonova, Gulrukhbegim")
        self.assertEqual(replacement["details"]["gender"], "female")
        self.assertEqual(len(replacement["history"]), 24)
        self.assertEqual(replacement["rating"]["standard"], 2349)
        self.assertEqual(replacement["results"], [])
        original = self.client.get("/api/uzbekistan/players/nadirjanova/").json()
        self.assertEqual(original["fide_id"], "14201232")
        self.assertTrue(original["results"])
        event = self.client.get("/api/uzbekistan/events/uzbekistan-championship-2025/").json()
        self.assertTrue(any(result["player_slug"] == "nadirjanova" for result in event["results"]))
        self.assertFalse(any(result["player_slug"] == "tokhirjonova" for result in event["results"]))

    def test_reimport_keeps_legacy_result_links_and_directory_selection(self):
        original = Player.objects.get(slug="nadirjanova")
        result_ids = list(original.results.order_by("pk").values_list("pk", flat=True))
        call_command("seed_archive", verbosity=0)
        original.refresh_from_db()
        self.assertFalse(original.is_listed)
        self.assertEqual(result_ids, list(original.results.order_by("pk").values_list("pk", flat=True)))
        self.assertEqual(Player.objects.filter(fide_id="14203626", is_listed=True).count(), 1)

    def test_fide_parser_reads_monthly_columns_and_ignores_estimated_values(self):
        html = "<tr><td>2026-Oct</td><td>2780</td><td>10</td><td>2704</td><td>0</td><td>2819</td><td>15</td></tr><tr><td>Expected</td><td>2799</td></tr>"
        records = parse_history(html)
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0][1], [2780, 2704, 2819])
        self.assertEqual(str(records[0][0]), "2026-10-01")


def top_html(count=100):
    return (
        "<div>Top 100 Players October 2026</div><table>"
        + "".join(
            f"<tr><td>{i}</td><td><a href=/profile/{100000 + i}>Player &amp; {i}</a></td><td>NOR</td><td class=rating_column>{2800 - i}</td><td>1990</td><td class=exp_column>{2800 - i + 0.7}</td><td class=exp_rank_column><span>{i}</span></td></tr>"
            for i in range(1, count + 1)
        )
        + "</table>"
    )


class WorldRatingTests(TestCase):
    def test_primary_list_parser_keeps_official_and_expected_separate(self):
        period, rows = parse_top_list(top_html())
        self.assertEqual(period, date(2026, 10, 1))
        self.assertEqual(len(rows), 100)
        self.assertEqual(rows[0]["rating"], 2799)
        self.assertEqual(rows[0]["expected_rating"], 2799.7)
        self.assertEqual(rows[0]["expected_rank"], 1)
        self.assertEqual(rows[0]["name"], "Player & 1")
        self.assertEqual(rows[0]["fide_id"], "100001")

    def test_missing_provisional_values_are_not_invented(self):
        _, rows = parse_top_list(top_html().replace("class=exp_column>2799.7", "class=exp_column>—"))
        self.assertIsNone(rows[0]["expected_rating"])
        self.assertEqual(rows[0]["rating"], 2799)

    def test_invalid_partial_duplicate_and_out_of_range_sources_are_rejected(self):
        for html in [
            "<html>Challenge</html>",
            top_html(2),
            top_html(50),
            top_html().replace("/profile/100002", "/profile/100001"),
            top_html().replace("class=rating_column>2799", "class=rating_column>9000"),
        ]:
            with self.subTest(source=html[:50]), self.assertRaises(ValueError):
                parse_top_list(html)

    @patch("apps.archive.ratings.fetch_top_list")
    def test_public_page_refreshes_once_and_reuses_valid_data(self, fetch):
        fetch.return_value = parse_top_list(top_html())
        first = self.client.get("/api/ratings/")
        second = self.client.get("/api/ratings/")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.json()["players"], first.json()["players"])
        self.assertFalse(first.json()["stale"])
        self.assertEqual(fetch.call_count, 1)
        self.assertEqual(first.json()["refresh_interval_seconds"], 900)
        self.assertIn("expected=show", first.json()["source_url"])

    @patch("apps.archive.ratings.fetch_top_list")
    def test_network_failure_keeps_last_good_snapshot_and_backs_off(self, fetch):
        period, rows = parse_top_list(top_html())
        checked = timezone.now() - timedelta(hours=1)
        cache = WorldRatingList.objects.create(
            discipline="standard", category="open", period=period, rows=rows, checked_at=checked
        )
        fetch.side_effect = requests.Timeout()
        response = self.client.get("/api/ratings/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["stale"])
        self.assertEqual(response.json()["players"], rows)
        cache.refresh_from_db()
        self.assertEqual(cache.checked_at, checked)
        self.client.get("/api/ratings/")
        self.assertEqual(fetch.call_count, 1)

    @patch("apps.archive.ratings.fetch_top_list", side_effect=requests.ConnectionError())
    def test_first_unavailable_source_has_explicit_error(self, fetch):
        self.assertEqual(self.client.get("/api/ratings/").status_code, 503)
        self.assertEqual(fetch.call_count, 1)

    @patch("apps.archive.ratings.fetch_top_list")
    def test_invalid_categories_cannot_select_arbitrary_upstream_urls(self, fetch):
        for query in ["discipline=bullet", "category=juniors", "discipline=https://example.com"]:
            self.assertEqual(self.client.get("/api/ratings/?" + query).status_code, 400)
        fetch.assert_not_called()

    @patch("apps.archive.ratings.fetch_top_list")
    def test_womens_rapid_list_is_independent_and_source_matches(self, fetch):
        fetch.return_value = parse_top_list(top_html())
        response = self.client.get("/api/ratings/?discipline=rapid&category=women")
        self.assertEqual(response.status_code, 200)
        fetch.assert_called_once_with("rapid", "women")
        self.assertIn("list=women_rapid", response.json()["source_url"])
        self.assertEqual(WorldRatingList.objects.filter(category="open").count(), 0)

    @patch("apps.archive.ratings.fetch_top_list")
    def test_old_source_cannot_replace_newer_list(self, fetch):
        period, rows = parse_top_list(top_html())
        cache = WorldRatingList.objects.create(
            discipline="standard", category="open", period=period, rows=rows, checked_at=timezone.now()
        )
        fetch.return_value = (date(2026, 9, 1), rows[:50])
        response = self.client.get("/api/ratings/")
        cache.refresh_from_db()
        self.assertTrue(response.json()["stale"])
        self.assertEqual(cache.period, period)
        self.assertEqual(len(cache.rows), 100)
