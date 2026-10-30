import io
from unittest.mock import patch

import chess
from django.core.management import call_command
from django.test import TestCase

from apps.accounts.models import Account
from apps.play.engine import EngineUnavailable
from apps.play.models import Game

from .learning_plan import learning_plan, topic_statistics
from .models import GameReview, Puzzle, PuzzleAttempt, StudyLesson, StudySession, TrainingRun


class GuidedStudiesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_archive", stdout=io.StringIO())
        call_command("seed_studies", stdout=io.StringIO())
        cls.owner = Account.objects.create_user(username="study-owner")
        cls.other = Account.objects.create_user(username="study-other")

    def start(self, slug="master-morphy-opera-1858"):
        self.client.force_login(self.owner)
        return self.client.post(f"/api/studies/{slug}/", {}, content_type="application/json").json()

    def action(self, session, action, move=None):
        return self.client.post(
            f"/api/study-sessions/{session['id']}/",
            {"action": action, "index": session["index"], "move": move},
            content_type="application/json",
        )

    def test_catalog_has_14_original_lessons_and_never_exposes_answers(self):
        data = self.client.get("/api/studies/").json()
        self.assertEqual(len(data), 14)
        self.assertEqual(sum(item["count"] for item in data), 39)
        for item in data:
            self.assertNotIn("checkpoints", item)
            self.assertNotIn("accepted", str(item))
        for lesson in StudyLesson.objects.all():
            for point in lesson.checkpoints:
                board = chess.Board(point["fen"])
                self.assertTrue(board.is_valid())
                for uci in point["accepted"]:
                    self.assertIn(chess.Move.from_uci(uci), board.legal_moves)

    def test_canonical_endgame_positions_retain_theoretical_result(self):
        philidor = StudyLesson.objects.get(slug="endgame-philidor").checkpoints[0]
        self.assertIn("b8b6", philidor["accepted"])
        self.assertNotIn("b8b5", philidor["accepted"])
        for point in StudyLesson.objects.get(slug="endgame-basic-mates").checkpoints:
            for move in point["accepted"]:
                board = chess.Board(point["fen"])
                board.push_uci(move)
                self.assertTrue(board.is_checkmate())

    def test_wrong_move_hint_alternative_and_resume_are_checked_on_server(self):
        state = self.start()
        first = StudySession.objects.get(pk=state["id"]).checkpoints[0]
        self.assertNotIn("solution", state["current"])
        self.assertNotIn("explanation", state["current"])
        self.assertEqual(self.action(state, "next").status_code, 400)
        board = chess.Board(first["fen"])
        wrong = next(move.uci() for move in board.legal_moves if move.uci() not in first["accepted"])
        state = self.action(state, "move", wrong).json()
        self.assertEqual(state["current"]["fen"], first["fen"])
        self.assertFalse(state["current"]["resolved"])
        state = self.action(state, "hint").json()
        self.assertIn("hint", state["current"])
        alternate = first["accepted"][-1]
        state = self.action(state, "move", alternate).json()
        self.assertTrue(state["current"]["correct"])
        self.assertEqual(state["independent"], 0)
        self.assertEqual(state["current"]["attempts"], 2)
        self.assertIn("explanation", state["current"])
        resumed = self.start()
        self.assertEqual(resumed["id"], state["id"])
        self.assertTrue(resumed["current"]["resolved"])
        state = self.action(state, "next").json()
        self.assertEqual(state["index"], 1)
        self.assertEqual(self.action({**state, "index": 0}, "next").status_code, 400)

    def test_reveal_does_not_award_independent_credit_and_finish_is_idempotent(self):
        state = self.start("endgame-basic-mates")
        state = self.action(state, "reveal").json()
        self.assertFalse(state["current"]["correct"])
        self.assertEqual(state["independent"], 0)
        state = self.action(state, "next").json()
        point = StudySession.objects.get(pk=state["id"]).checkpoints[1]
        state = self.action(state, "move", point["accepted"][0]).json()
        state = self.action(state, "next").json()
        self.assertTrue(state["finished"])
        self.assertEqual(state["independent"], 1)
        self.assertIsNotNone(state["review_due"])
        self.assertEqual(len(state["recap"]), 2)
        self.assertEqual(self.action(state, "next").json()["independent"], 1)
        self.owner.refresh_from_db()
        self.assertEqual(self.owner.puzzle_rating, 1000)

    def test_sessions_are_private_and_invalid_moves_do_not_change_progress(self):
        state = self.start()
        self.assertEqual(self.action(state, "move", "e1e8").status_code, 400)
        self.assertEqual(StudySession.objects.get(pk=state["id"]).answers[0]["attempts"], 0)
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(f"/api/study-sessions/{state['id']}/").status_code, 404)
        self.assertEqual(self.action(state, "reveal").status_code, 404)
        self.client.logout()
        self.assertIn(
            self.client.post(
                "/api/studies/master-morphy-opera-1858/", {}, content_type="application/json"
            ).status_code,
            (401, 403),
        )

    def test_endgame_can_continue_against_engine_only_from_a_finished_owned_session(self):
        state = self.start("endgame-basic-mates")
        url = f"/api/study-sessions/{state['id']}/play/"
        self.assertEqual(self.client.post(url, {}, content_type="application/json").status_code, 404)
        for _ in range(2):
            state = self.action(state, "reveal").json()
            state = self.action(state, "next").json()
        response = self.client.post(url, {"index": 1}, content_type="application/json")
        self.assertEqual(response.status_code, 201)
        game = Game.objects.get(pk=response.json()["url"].split("/")[-1])
        self.assertFalse(game.rated)
        self.assertEqual(game.white_id, self.owner.pk)
        self.assertEqual(game.start_fen, StudySession.objects.get(pk=state["id"]).checkpoints[1]["fen"])


class PersonalReviewTests(TestCase):
    def setUp(self):
        self.user = Account.objects.create_user(username="review-owner")
        self.other = Account.objects.create_user(username="review-other")
        self.game = Game.objects.create(
            white=self.user,
            mode="computer",
            status="finished",
            result="0-1",
            moves=["f2f3", "e7e5", "g2g4", "d8h4"],
        )
        self.url = f"/api/games/{self.game.pk}/review/"
        self.client.force_login(self.user)

    def test_native_engine_finds_a_missed_defence_and_practice_uses_saved_positions(self):
        response = self.client.post(self.url, {}, content_type="application/json")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["ready"])
        self.assertEqual(data["total"], 2)
        self.assertTrue(data["items"])
        self.assertNotIn("accepted", str(data))
        with patch("apps.play.reviews.build_review") as calculate:
            self.assertEqual(self.client.post(self.url, {}, content_type="application/json").status_code, 200)
            calculate.assert_not_called()
        state = self.client.post(self.url + "practice/", {}, content_type="application/json").json()
        self.assertEqual(state["source_game"], str(self.game.pk))
        self.assertNotIn("solution", state["current"])
        self.assertNotIn("explanation", state["current"])
        session_url = f"/api/study-sessions/{state['id']}/"
        self.assertEqual(self.client.get(session_url).status_code, 200)
        revealed = self.client.post(
            session_url,
            {"action": "reveal", "index": state["index"]},
            content_type="application/json",
        )
        self.assertEqual(revealed.status_code, 200)
        self.assertTrue(revealed.json()["current"]["resolved"])

    def test_active_games_spectators_and_engine_failure_cannot_create_a_review(self):
        self.client.force_login(self.other)
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(self.client.post(self.url, {}, content_type="application/json").status_code, 404)
        self.client.force_login(self.user)
        self.game.status = "active"
        self.game.save()
        self.assertEqual(self.client.post(self.url, {}, content_type="application/json").status_code, 400)
        self.game.status = "finished"
        self.game.save()
        with patch("apps.play.reviews.build_review", side_effect=EngineUnavailable()):
            self.assertEqual(self.client.post(self.url, {}, content_type="application/json").status_code, 503)
        self.assertEqual(GameReview.objects.count(), 0)


class LearningPlanTests(TestCase):
    def setUp(self):
        self.user = Account.objects.create_user(username="plan-owner")

    def attempt(self, key, solved, themes, mode="practice"):
        puzzle, _ = Puzzle.objects.get_or_create(
            key=key, defaults={"fen": chess.Board().fen(), "moves": ["e2e4"], "themes": themes}
        )
        run = TrainingRun.objects.create(user=self.user, mode=mode, puzzle_ids=[puzzle.pk])
        return PuzzleAttempt.objects.create(user=self.user, run=run, puzzle=puzzle, solved=solved)

    def test_weak_topic_uses_denominator_and_ignores_timed_and_repeated_positions(self):
        for i in range(5):
            self.attempt(f"pin-{i}", i == 0, ["pin"])
        for i in range(10):
            self.attempt(f"fork-{i}", i < 8, ["fork"])
        for i in range(10):
            self.attempt(f"rush-{i}", False, ["fork"], "storm")
        self.attempt("pin-1", True, ["pin"])
        stats = topic_statistics(self.user)
        pin = next(row for row in stats if row["key"] == "pin")
        self.assertEqual((pin["attempts"], pin["solved"]), (5, 2))
        plan = learning_plan(self.user)
        self.assertIn("pin", plan["steps"][1]["url"])
        self.assertIn("count=5", plan["steps"][1]["url"])

    def test_small_sample_does_not_label_a_learner_weak_and_other_users_do_not_leak(self):
        self.attempt("one", False, ["pin"])
        stats = topic_statistics(self.user)
        self.assertFalse(stats[0]["enough"])
        self.assertNotIn("theme=", learning_plan(self.user)["steps"][1]["url"])

    def test_short_practice_is_bounded_and_progress_does_not_accept_client_credit(self):
        for i in range(7):
            self.attempt(f"p-{i}", True, ["fork"])
        self.client.force_login(self.user)
        result = self.client.post(
            "/api/training/start/", {"mode": "practice", "count": 5}, content_type="application/json"
        )
        self.assertEqual(result.status_code, 201)
        self.assertEqual(result.json()["total"], 5)
        for count in [0, 21, 1.5, None]:
            if count is None:
                continue
            self.assertEqual(
                self.client.post(
                    "/api/training/start/", {"count": count}, content_type="application/json"
                ).status_code,
                400,
            )
