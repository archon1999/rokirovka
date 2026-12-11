import io
import json
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

from django.conf import settings
from django.core.management import call_command
from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext

from apps.academy.models import Bookmark
from apps.accounts.models import Account

from .competitions import seed_competitions, validate_competitions
from .models import Event, MasterGame, Player, RatingSnapshot, Result, Season, WorldRatingList


class CompetitionCollectionTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_archive", verbosity=0, stdout=io.StringIO())
        cls.path = settings.BASE_DIR.parent / "content/events.json"
        cls.records = json.loads(cls.path.read_text(encoding="utf-8"))

    def test_collection_covers_missing_years_and_all_six_profile_histories(self):
        self.assertEqual(Event.objects.count(), len(self.records))
        self.assertEqual(Result.objects.count(), sum(len(event["results"]) for event in self.records))
        self.assertEqual(
            set(Season.objects.values_list("year", flat=True)),
            {
                2004,
                2018,
                2021,
                2022,
                2023,
                2024,
                2025,
                2026,
            },
        )
        for player in Player.objects.all():
            with self.subTest(player=player.slug):
                data = self.client.get(f"/api/uzbekistan/players/{player.slug}/").json()
                if player.slug == "tokhirjonova":
                    self.assertEqual(data["results"], [])
                    continue
                self.assertTrue(player.results.exists())
                self.assertTrue(data["results"])
                dates = [result["date"] for result in data["results"]]
                self.assertEqual(dates, sorted(dates, reverse=True))

    def test_details_expose_scores_awards_and_individual_board_categories(self):
        for record in self.records:
            with self.subTest(event=record["slug"]):
                response = self.client.get(f"/api/uzbekistan/events/{record['slug']}/")
                self.assertEqual(response.status_code, 200)
                data = response.json()
                self.assertEqual(len(data["results"]), len(record["results"]))
                for expected in record["results"]:
                    result = next(
                        row
                        for row in data["results"]
                        if row["category"] == expected["category"]
                        and row["player_slug"] == expected.get("player_slug")
                        and (expected.get("player_slug") or row["name"] == expected["name"])
                    )
                    self.assertEqual(result["score"], expected["score"])
                    self.assertEqual(result["award"], expected["award"])
                    self.assertEqual(result["rank"], expected["rank"])
                    self.assertEqual(result["source_url"], expected.get("source_url", record["source_url"]))
        olympiad = Event.objects.get(slug="olympiad-2024")
        self.assertEqual(olympiad.results.get(player__slug="vokhidov").category, "Ochiq yo‘nalish · 4-doska")
        self.assertEqual(olympiad.results.get(player__slug="vokhidov").rank, 1)
        self.assertEqual(olympiad.results.get(player=None, category="Ochiq yo‘nalish").rank, 3)

    def test_samarkand_team_gold_reaches_all_five_profiles_without_inventing_board_medals(self):
        event = Event.objects.get(slug="olympiad-2026")
        roster = {"abdusattorov", "sindarov", "yakubboev", "vokhidov", "madaminov"}
        team_gold = event.results.filter(category="Ochiq yo‘nalish · jamoaviy")
        self.assertEqual(set(team_gold.values_list("player__slug", flat=True)), roster)
        self.assertTrue(all(r.rank == 1 and r.award == "Jamoaviy oltin medal" for r in team_gold))
        self.assertEqual(event.results.filter(category__contains="doska").count(), 1)
        self.assertEqual(event.results.get(category__contains="doska").player.slug, "abdusattorov")
        self.assertFalse(event.results.filter(player__slug="kasimdzhanov").exists())
        for slug in roster:
            profile = self.client.get(f"/api/uzbekistan/players/{slug}/").json()
            gold = [
                r
                for r in profile["results"]
                if r["event_slug"] == event.slug and r["category"] == "Ochiq yo‘nalish · jamoaviy"
            ]
            self.assertEqual(len(gold), 1)

    def test_existing_scores_are_linked_to_their_competition_and_still_replay(self):
        expected = {
            "world-rapid-2021": 1,
            "world-youth-2024": 2,
            "fide-world-championship-2004": 2,
        }
        for slug, count in expected.items():
            data = self.client.get(f"/api/uzbekistan/events/{slug}/").json()
            self.assertEqual(len(data["games"]), count)
            for game in data["games"]:
                self.assertEqual(game["event_slug"], slug)
                self.assertLessEqual(data["start_date"], game["date"])
                self.assertLessEqual(game["date"], data["end_date"])
                replay = self.client.get(f"/api/uzbekistan/games/{game['slug']}/").json()
                self.assertGreater(len(replay["moves"]), 20)

    def test_competition_only_import_is_idempotent_and_preserves_other_data(self):
        user = Account.objects.create_user(username="archive-reader", puzzle_rating=1450)
        bookmark = Bookmark.objects.create(user=user, kind="lesson", slug="remember-this")
        player = Player.objects.get(slug="abdusattorov")
        player.bio = "Locally edited biography"
        player.save(update_fields=["bio"])
        rating = RatingSnapshot.objects.filter(player=player).first()
        rating.standard = 2801
        rating.save()
        snapshot = {
            "users": list(Account.objects.order_by("pk").values()),
            "bookmarks": list(Bookmark.objects.order_by("pk").values()),
            "players": list(Player.objects.order_by("pk").values()),
            "ratings": list(RatingSnapshot.objects.order_by("pk").values()),
            "cache": list(WorldRatingList.objects.order_by("pk").values()),
            "games": list(MasterGame.objects.order_by("pk").values()),
        }
        counts = (Season.objects.count(), Event.objects.count(), Result.objects.count())
        for _ in range(2):
            call_command("seed_archive", events_only=True, stdout=io.StringIO())
        self.assertEqual(counts, (Season.objects.count(), Event.objects.count(), Result.objects.count()))
        for key, model in [
            ("users", Account),
            ("bookmarks", Bookmark),
            ("players", Player),
            ("ratings", RatingSnapshot),
            ("cache", WorldRatingList),
            ("games", MasterGame),
        ]:
            self.assertEqual(snapshot[key], list(model.objects.order_by("pk").values()), key)
        self.assertTrue(Bookmark.objects.filter(pk=bookmark.pk).exists())

    def test_invalid_collection_does_not_partially_update_existing_results(self):
        records = deepcopy(self.records)
        records[0]["summary"] = "This must not be stored."
        records[-1]["results"][0]["player_slug"] = "unknown-player"
        before = list(Event.objects.values())
        with TemporaryDirectory() as directory:
            path = Path(directory) / "broken.json"
            path.write_text(json.dumps(records), encoding="utf-8")
            with self.assertRaises(ValueError):
                seed_competitions(path, {player.slug: player for player in Player.objects.all()})
        self.assertEqual(before, list(Event.objects.values()))

    def test_duplicate_subjects_bad_dates_and_unsourced_results_are_rejected(self):
        record = self.records[0]
        players = {player.slug: player for player in Player.objects.all()}
        for mutation in [
            [record, record],
            [{**record, "end_date": "2020-01-01"}],
            [{**record, "results": [record["results"][0]] * 2}],
            [{**record, "results": [{**record["results"][0], "source_url": "http://unverified.test"}]}],
            [{**record, "results": [{**record["results"][0], "rank": 0}]}],
            [{**record, "results": [{**record["results"][0], "name": "Ambiguous", "player_slug": "sindarov"}]}],
            [{**record, "results": []}],
            ["not-an-object"],
        ]:
            with self.subTest(records=mutation), self.assertRaises(ValueError):
                validate_competitions(mutation, players)

    def test_editorial_import_preserves_current_rating_snapshots(self):
        rating = RatingSnapshot.objects.filter(player__slug="sindarov").latest("period")
        rating.standard = 2782
        rating.save(update_fields=["standard"])
        Player.objects.filter(slug="sindarov").update(bio="Prior biography")
        call_command("seed_archive", "--skip-ratings", stdout=io.StringIO())
        rating.refresh_from_db()
        self.assertEqual(rating.standard, 2782)
        self.assertIn("jahon chempioni", Player.objects.get(slug="sindarov").bio)

    def test_overview_query_count_stays_bounded_for_eight_seasons(self):
        with CaptureQueriesContext(connection) as queries:
            response = self.client.get("/api/uzbekistan/")
        self.assertLessEqual(len(queries), 12)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(sum(len(season["events"]) for season in response.json()["seasons"]), len(self.records))
