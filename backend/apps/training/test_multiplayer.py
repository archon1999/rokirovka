from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.accounts.models import Account

from .models import Puzzle, RaceRoom


class RaceTests(TestCase):
    def setUp(self):
        self.owner = Account.objects.create_user(username="owner")
        self.other = Account.objects.create_user(username="opponent")
        Puzzle.objects.create(
            key="mate", fen="7k/8/5KQ1/8/8/8/8/8 w - - 0 1", moves=["g6g7"], rating=600, themes=["mateIn1"]
        )
        self.client.force_login(self.owner)
        self.room = self.client.post("/api/races/", {}, content_type="application/json").json()

    def test_players_receive_same_puzzle_order_and_common_clock(self):
        self.client.force_login(self.other)
        joined = self.client.post(f"/api/races/{self.room['id']}/").json()
        room = RaceRoom.objects.get(pk=self.room["id"])
        runs = list(room.runs.all())
        self.assertEqual(runs[0].puzzle_ids, runs[1].puzzle_ids)
        self.assertNotEqual(self.room["run_id"], joined["run_id"])
        self.client.force_login(self.owner)
        response = self.client.post(f"/api/races/{room.id}/start/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(set(room.runs.values_list("expires_at", flat=True))), 1)

    def test_cannot_start_solo_and_only_owner_can_start(self):
        self.assertEqual(self.client.post(f"/api/races/{self.room['id']}/start/").status_code, 400)
        self.client.force_login(self.other)
        self.client.post(f"/api/races/{self.room['id']}/")
        self.assertEqual(self.client.post(f"/api/races/{self.room['id']}/start/").status_code, 403)

    def test_solutions_and_moves_cannot_be_accessed_before_start(self):
        run = self.room["run_id"]
        pending = self.client.get(f"/api/training/runs/{run}/").json()
        self.assertNotIn("puzzle", pending)
        self.assertNotIn("last_move", pending)
        self.assertEqual(self.client.post(f"/api/training/runs/{run}/reveal/").status_code, 400)
        self.assertEqual(self.client.post(f"/api/training/runs/{run}/next/").status_code, 400)
        self.assertEqual(
            self.client.post(
                f"/api/training/runs/{run}/move/", {"move": "g6g7"}, content_type="application/json"
            ).status_code,
            400,
        )

    def test_join_after_start_is_rejected(self):
        room = RaceRoom.objects.get(pk=self.room["id"])
        room.starts_at = timezone.now() - timedelta(seconds=5)
        room.expires_at = timezone.now() + timedelta(minutes=2)
        room.save()
        self.client.force_login(self.other)
        self.assertEqual(self.client.post(f"/api/races/{room.id}/").status_code, 400)

    def test_race_finishes_when_all_players_stop_before_the_clock_expires(self):
        self.client.force_login(self.other)
        joined = self.client.post(f"/api/races/{self.room['id']}/").json()
        self.client.force_login(self.owner)
        started = self.client.post(f"/api/races/{self.room['id']}/start/").json()
        self.assertFalse(started["finished"])
        self.client.delete(f"/api/training/runs/{self.room['run_id']}/")
        self.assertFalse(self.client.get(f"/api/races/{self.room['id']}/").json()["finished"])
        self.client.force_login(self.other)
        self.client.delete(f"/api/training/runs/{joined['run_id']}/")
        finished = self.client.get(f"/api/races/{self.room['id']}/").json()
        self.assertTrue(finished["finished"])
        self.assertGreater(RaceRoom.objects.get(pk=self.room["id"]).expires_at, timezone.now())
        self.assertEqual(len(finished["players"]), 2)
