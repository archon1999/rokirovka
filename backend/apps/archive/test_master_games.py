import io
import json
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

import chess.pgn
from django.conf import settings
from django.core.management import call_command
from django.test import TestCase

from .master_games import seed_master_games, validate_record
from .models import Event, MasterGame, Player


class MasterCollectionTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_archive", verbosity=0)
        cls.records = json.loads(
            (settings.BASE_DIR.parent / "content/master-games.json").read_text(encoding="utf-8")
        )

    def test_every_curated_score_replays_and_its_study_position_is_reachable(self):
        for record in self.records:
            with self.subTest(game=record["slug"]):
                game = MasterGame.objects.get(slug=record["slug"])
                data = self.client.get(f"/api/master-games/{game.slug}/").json()
                score = chess.pgn.read_game(io.StringIO(data["pgn"]))
                self.assertFalse(score.errors)
                self.assertEqual(len(data["moves"]), data["details"]["ply_count"])
                self.assertEqual(data["result"], data["headers"]["Result"])
                self.assertEqual(data["white"], data["headers"]["White"])
                self.assertEqual(data["black"], data["headers"]["Black"])
                board = score.board()
                for move in data["moves"][: data["details"]["focus_ply"]]:
                    board.push_uci(move)
                self.assertEqual(board.fen(), data["details"]["focus_fen"])
                for node in score.mainline():
                    self.assertFalse(node.comment)
                    self.assertFalse(node.nags)
                    self.assertLessEqual(len(node.variations), 1)

    def test_historical_precision_and_unplayed_demonstrations_are_not_invented(self):
        opera = self.client.get("/api/master-games/morphy-opera-1858/").json()
        self.assertIsNone(opera["date"])
        self.assertEqual(opera["year"], 1858)
        self.assertEqual(opera["headers"]["Date"], "1858.??.??")
        for slug, plies, last in [
            ("steinitz-bardeleben-1895", 49, "Rxh7+"),
            ("kasparov-topalov-1999", 87, "Qa7"),
            ("carlsen-karjakin-2016-rapid4", 99, "Qh6+"),
        ]:
            data = self.client.get(f"/api/master-games/{slug}/").json()
            self.assertEqual(len(data["moves"]), plies)
            self.assertEqual(data["san"][-1], last)
            self.assertEqual(data["result"], "1-0")
        for slug, played in [
            ("mallick-khamdamova-2024-world-youth", "2024-11-08"),
            ("wei-yi-sindarov-2025-world-cup-final", "2025-11-26"),
            ("gukesh-carlsen-2025-norway", "2025-06-01"),
        ]:
            data = self.client.get(f"/api/master-games/{slug}/").json()
            self.assertEqual(data["date"], played)
            self.assertNotEqual(data["details"]["original_date"], data["headers"]["Date"])

    def test_profiles_have_multiple_games_and_world_games_do_not_leak_into_uzbekistan(self):
        for player in Player.objects.all():
            data = self.client.get(f"/api/uzbekistan/players/{player.slug}/").json()
            if player.slug != "tokhirjonova":
                self.assertTrue(data["results"])
            if player.slug in {
                "abdusattorov",
                "sindarov",
                "yakubboev",
                "vokhidov",
                "khamdamova",
                "kasimdzhanov",
            }:
                self.assertGreaterEqual(len(data["games"]), 2)
            for game in data["games"]:
                self.assertEqual(game["collection"], "uzbek")
                self.assertIn(player.slug, [p["slug"] for p in game["players"]])
        overview = self.client.get("/api/uzbekistan/").json()
        self.assertEqual(overview["game_count"], 19)
        self.assertEqual(len(overview["games"]), 6)
        self.assertTrue(all(g["players"] for g in overview["games"]))

    def test_catalog_has_modern_rapid_and_blitz_but_defers_full_scores_to_detail(self):
        data = self.client.get("/api/master-games/").json()
        self.assertEqual(len(data["games"]), 41)
        self.assertEqual(len(data["players"]), 6)
        for game in data["games"]:
            self.assertNotIn("pgn", game)
            self.assertNotIn("moves", game)
        media = [g for g in data["games"] if g["details"].get("media_note")]
        self.assertGreaterEqual(len(media), 7)
        self.assertTrue(all(g["year"] >= 2001 for g in media))
        self.assertEqual(sum(g["details"]["speed"] == "blitz" for g in media), 2)
        self.assertGreaterEqual(sum(g["details"]["speed"] == "rapid" for g in media), 2)
        self.assertEqual(self.client.get("/api/master-games/missing/").status_code, 404)
        results = self.client.get("/api/search/?q=Fischer").json()
        self.assertTrue(any(r["kind"] == "Partiya" and "master=" in r["url"] for r in results))

    def test_sindarov_clutch_game_has_verified_date_format_and_player_link(self):
        slug = "nakamura-sindarov-2026-clutch-chess"
        data = self.client.get(f"/api/master-games/{slug}/").json()
        self.assertEqual(data["date"], "2026-10-29")
        self.assertEqual(data["headers"]["Date"], "2026.10.29")
        self.assertEqual(data["headers"]["TimeControl"], "600+5")
        self.assertEqual(data["details"]["original_date"], "2026.10.27")
        self.assertEqual(data["details"]["speed"], "rapid")
        self.assertEqual(data["result"], "0-1")
        self.assertEqual(len(data["moves"]), 76)
        self.assertEqual(data["san"][45], "Bxg4")
        self.assertEqual(data["san"][-1], "Bc1")
        self.assertEqual([p["slug"] for p in data["players"]], ["sindarov"])
        profile = self.client.get("/api/uzbekistan/players/sindarov/").json()
        self.assertIn(slug, [g["slug"] for g in profile["games"]])

    def test_seed_is_idempotent_and_rejects_an_invalid_batch_without_partial_writes(self):
        count = MasterGame.objects.count()
        call_command("seed_archive", verbosity=0)
        self.assertEqual(MasterGame.objects.count(), count)
        players = {p.slug: p for p in Player.objects.all()}
        events = {e.slug: e for e in Event.objects.all()}
        broken = deepcopy(self.records[:2])
        original = MasterGame.objects.get(slug=broken[0]["slug"]).summary
        broken[0]["summary"] = "Should not be stored"
        broken[1]["details"]["focus_ply"] = 10000
        with TemporaryDirectory() as directory:
            path = Path(directory) / "invalid.json"
            path.write_text(json.dumps(broken), encoding="utf-8")
            with self.assertRaises(ValueError):
                seed_master_games(path, players, events)
        self.assertEqual(MasterGame.objects.get(slug=broken[0]["slug"]).summary, original)
        for mutation in [
            {"player_fide_ids": ["14200244"]},
            {"date": "2020-01-01"},
            {"pgn": self.records[0]["pgn"] + "\n\n" + self.records[0]["pgn"]},
        ]:
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                validate_record({**self.records[0], **mutation}, players, events)
