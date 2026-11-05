from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.accounts.models import Account

from .models import Puzzle, RaceRoom, TrainingRun
from .services import load_puzzle, play_move


class RunReviewTests(TestCase):
    def setUp(self):
        self.user = Account.objects.create_user(username="reviewer")
        self.other = Account.objects.create_user(username="other-reviewer")
        self.puzzles = [
            Puzzle.objects.create(
                key=f"review-{index}",
                fen="7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
                moves=["g6g7"],
                rating=900 + index,
                explanation="Farzin bilan mot.",
            )
            for index in range(3)
        ]
        self.ids = [self.puzzles[1].pk, self.puzzles[0].pk, self.puzzles[2].pk]
        self.run = TrainingRun(user=self.user, mode="practice", puzzle_ids=self.ids)
        load_puzzle(self.run)
        self.run.save()
        self.url = f"/api/training/runs/{self.run.pk}/"
        self.client.force_login(self.user)

    def test_active_run_does_not_expose_results_or_unseen_solutions(self):
        play_move(self.user, self.run.pk, "g6g7")
        payload = self.client.get(self.url).json()
        self.assertNotIn("results", payload)
        self.client.post(self.url + "next/")
        payload = self.client.get(self.url).json()
        self.assertNotIn("solution", payload)
        self.assertNotIn("results", payload)

    def test_finished_review_keeps_order_outcomes_and_only_attempted_puzzles(self):
        play_move(self.user, self.run.pk, "g6g7")
        self.client.post(self.url + "next/")
        play_move(self.user, self.run.pk, "g6h6")
        payload = self.client.delete(self.url).json()
        rows = payload["results"]
        self.assertEqual([row["puzzle_id"] for row in rows], self.ids[:2])
        self.assertEqual([row["position"] for row in rows], [1, 2])
        self.assertEqual([row["solved"] for row in rows], [True, False])
        self.assertEqual(rows[0]["rating"], self.puzzles[1].rating)
        self.assertGreater(rows[0]["rating_change"], 0)
        self.assertEqual(rows[1]["solution"]["san"], ["Qg7#"])
        self.assertEqual(rows[1]["solution"]["fen"], self.puzzles[0].fen)
        self.assertEqual(self.client.get(self.url).json()["results"], rows)
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_expired_run_can_review_completed_answers(self):
        self.run.mode = "storm"
        self.run.save(update_fields=["mode"])
        play_move(self.user, self.run.pk, "g6g7")
        TrainingRun.objects.filter(pk=self.run.pk).update(expires_at=timezone.now() - timedelta(seconds=1))
        payload = self.client.get(self.url).json()
        self.assertTrue(payload["finished"])
        self.assertEqual(len(payload["results"]), 1)
        self.assertTrue(payload["results"][0]["solved"])

    def test_race_review_contains_only_the_current_players_outcomes(self):
        room = RaceRoom.objects.create(
            owner=self.user,
            puzzle_ids=self.ids,
            starts_at=timezone.now() - timedelta(seconds=5),
            expires_at=timezone.now() + timedelta(minutes=2),
        )
        self.run.mode, self.run.room = "race", room
        self.run.save(update_fields=["mode", "room"])
        other_run = TrainingRun(user=self.other, mode="race", room=room, puzzle_ids=self.ids)
        load_puzzle(other_run)
        other_run.save()
        play_move(self.user, self.run.pk, "g6g7")
        play_move(self.other, other_run.pk, "g6h6")
        rows = self.client.delete(self.url).json()["results"]
        self.assertEqual(len(rows), 1)
        self.assertTrue(rows[0]["solved"])
        self.client.force_login(self.other)
        rows = self.client.delete(f"/api/training/runs/{other_run.pk}/").json()["results"]
        self.assertFalse(rows[0]["solved"])
