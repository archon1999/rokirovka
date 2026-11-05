from datetime import timedelta

import chess
from django.test import TestCase
from django.utils import timezone

from apps.accounts.models import Account
from apps.training.models import Puzzle, PuzzleAttempt, TrainingRun
from apps.training.services import play_move, start_run


class PuzzleTests(TestCase):
    def setUp(self):
        self.user = Account.objects.create_user(username="solver")
        self.client.force_login(self.user)
        self.puzzle = Puzzle.objects.create(
            key="test-mate",
            fen="7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
            moves=["g6g7"],
            rating=900,
            themes=["mateIn1"],
        )

    def test_solutions_not_in_active_run_payload(self):
        response = self.client.post(
            "/api/training/start/", {"mode": "practice"}, content_type="application/json"
        )
        self.assertEqual(response.status_code, 201)
        self.assertNotIn("solution", response.json())
        self.assertNotIn("moves", response.json()["puzzle"])
        self.assertIsNone(response.json()["last_move"])

    def test_correct_move_updates_rating_once_per_puzzle(self):
        run = start_run(self.user, "practice")
        result = play_move(self.user, run.id, "g6g7")
        self.assertTrue(result["correct"])
        self.assertEqual(result["score"], 1)
        self.assertEqual(result["last_move"], "g6g7")
        self.assertTrue(self.client.get(f"/api/training/runs/{run.id}/").json()["correct"])
        self.user.refresh_from_db()
        rating = self.user.puzzle_rating
        self.assertGreater(rating, 1000)
        again = start_run(self.user, "practice")
        play_move(self.user, again.id, "g6g7")
        self.user.refresh_from_db()
        self.assertEqual(self.user.puzzle_rating, rating)
        self.assertEqual(PuzzleAttempt.objects.filter(user=self.user, rated=True).count(), 1)

    def test_direct_daily_open_reuses_todays_result_and_rolls_over(self):
        def open_daily():
            response = self.client.post(
                "/api/training/start/", {"mode": "daily", "resume_daily": True},
                content_type="application/json",
            )
            self.assertEqual(response.status_code, 201)
            return response.json()

        first = open_daily()
        self.assertEqual(open_daily()["id"], first["id"])
        self.assertTrue(play_move(self.user, first["id"], "g6g7")["correct"])
        result = open_daily()
        self.assertEqual(result["id"], first["id"])
        self.assertTrue(result["finished"])
        self.assertEqual(result["score"], 1)
        self.assertEqual(TrainingRun.objects.filter(user=self.user, mode="daily").count(), 1)

        TrainingRun.objects.filter(pk=first["id"]).update(created_at=timezone.now() - timedelta(days=1))
        tomorrow = open_daily()
        self.assertNotEqual(tomorrow["id"], first["id"])
        self.assertFalse(tomorrow["finished"])

    def test_wrong_move_marks_failure_and_reduces_rating(self):
        run = start_run(self.user, "practice")
        result = play_move(self.user, run.id, "g6h6")
        self.assertFalse(result["correct"])
        self.assertTrue(result["puzzle_done"])
        self.assertIn("solution", result)
        self.user.refresh_from_db()
        self.assertLess(self.user.puzzle_rating, 1000)

    def test_alternative_checkmate_does_not_highlight_a_move_that_was_not_played(self):
        self.puzzle.fen = "7k/5Q2/6K1/8/8/8/8/8 w - - 0 1"
        self.puzzle.moves = ["f7g7"]
        self.puzzle.save()
        run = start_run(self.user, "practice")
        result = play_move(self.user, run.id, "f7f8")
        self.assertTrue(result["correct"])
        self.assertTrue(chess.Board(result["puzzle"]["fen"]).is_checkmate())
        self.assertIsNone(result["last_move"])
        self.assertIsNone(self.client.get(f"/api/training/runs/{run.id}/").json()["last_move"])

    def test_illegal_move_is_rejected_without_consuming_attempt(self):
        run = start_run(self.user, "practice")
        response = self.client.post(
            f"/api/training/runs/{run.id}/move/", {"move": "f6h8"}, content_type="application/json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(PuzzleAttempt.objects.count(), 0)

    def test_other_user_cannot_read_or_move_my_run(self):
        run = start_run(self.user, "practice")
        other = Account.objects.create_user(username="intruder")
        self.client.force_login(other)
        self.assertEqual(self.client.get(f"/api/training/runs/{run.id}/").status_code, 404)
        self.assertEqual(
            self.client.post(
                f"/api/training/runs/{run.id}/move/", {"move": "g6g7"}, content_type="application/json"
            ).status_code,
            404,
        )

    def test_storm_is_unrated_and_wrong_move_penalizes_clock(self):
        run = start_run(self.user, "storm")
        expiry = run.expires_at
        result = play_move(self.user, run.id, "g6h6")
        run.refresh_from_db()
        self.assertEqual(run.expires_at, expiry - timedelta(seconds=10))
        self.assertEqual(result["mistakes"], 1)
        self.user.refresh_from_db()
        self.assertEqual(self.user.puzzle_rating, 1000)

    def test_expired_storm_cannot_gain_points(self):
        run = start_run(self.user, "storm")
        run.expires_at = timezone.now() - timedelta(seconds=1)
        run.save()
        result = play_move(self.user, run.id, "g6g7")
        self.assertTrue(result["finished"])
        self.assertEqual(result["score"], 0)

    def test_streak_ends_on_first_error(self):
        run = start_run(self.user, "streak")
        result = play_move(self.user, run.id, "g6h6")
        self.assertTrue(result["finished"])

    def test_cannot_skip_unfinished_puzzle_or_replay_completed_move(self):
        run = start_run(self.user, "practice")
        self.assertEqual(self.client.post(f"/api/training/runs/{run.id}/next/").status_code, 400)
        play_move(self.user, run.id, "g6g7")
        self.assertEqual(
            self.client.post(
                f"/api/training/runs/{run.id}/move/", {"move": "g6g7"}, content_type="application/json"
            ).status_code,
            400,
        )

    def test_finished_short_practice_keeps_the_last_board_and_solution(self):
        run = start_run(self.user, "practice", count=1)
        play_move(self.user, run.pk, "g6g7")
        response = self.client.post(f"/api/training/runs/{run.pk}/next/")
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertTrue(result["finished"])
        self.assertEqual((result["position"], result["total"]), (1, 1))
        self.assertEqual(result["puzzle"]["id"], self.puzzle.pk)
        self.assertEqual(result["solution"]["moves"], ["g6g7"])
        self.assertTrue(result["correct"])

    def test_reveal_counts_as_failed_attempt(self):
        run = start_run(self.user, "practice")
        response = self.client.post(f"/api/training/runs/{run.id}/reveal/")
        self.assertTrue(response.json()["puzzle_done"])
        self.assertFalse(PuzzleAttempt.objects.get(run=run).solved)
        self.assertFalse(self.client.get(f"/api/training/runs/{run.id}/").json()["correct"])

    def test_multi_move_solution_autoplays_opponent(self):
        self.puzzle.delete()
        Puzzle.objects.create(
            key="line",
            fen="8/3q3k/8/8/4N3/8/8/4K3 w - - 0 1",
            moves=["e4f6", "h7h8", "f6d7"],
            rating=1200,
            themes=["fork"],
        )
        run = start_run(self.user, "practice")
        result = play_move(self.user, run.id, "e4f6")
        self.assertTrue(result["correct"])
        self.assertFalse(result["puzzle_done"])
        self.assertEqual(result["score"], 0)
        self.assertEqual(result["last_move"], "h7h8")
        self.assertNotIn("solution", result)
        self.assertEqual(
            chess.Board(result["puzzle"]["fen"]).piece_at(chess.H8), chess.Piece(chess.KING, chess.BLACK)
        )
        result = play_move(self.user, run.id, "f6d7")
        self.assertTrue(result["puzzle_done"])
        self.assertEqual(result["score"], 1)
        self.assertEqual(result["last_move"], "f6d7")
