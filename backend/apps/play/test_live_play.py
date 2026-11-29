from datetime import timedelta
from unittest.mock import Mock, patch

import chess
import chess.engine
from django.test import TestCase
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import Account

from .fair_play import classify_sample, score_next_sample
from .models import FairPlayReview, FairPlaySample, Game
from .services import game_action, game_payload, move_game, set_premove


class PremoveTests(TestCase):
    def setUp(self):
        self.white = Account.objects.create_user(username="white")
        self.black = Account.objects.create_user(username="black")
        self.guest = Account.objects.create_user(username="spectator")
        self.game = Game.objects.create(
            mode="friend", white=self.white, black=self.black, last_move_at=timezone.now()
        )

    def test_private_single_reply_is_atomic_and_costs_no_clock_time(self):
        game = set_premove(self.black, self.game.pk, "e7e5", 0)
        self.assertEqual(game_payload(game, self.black)["premove"], "e7e5")
        for viewer in (self.white, self.guest):
            self.assertIsNone(game_payload(game, viewer)["premove"])
        self.assertEqual(game.revision, 0)
        game = set_premove(self.black, game.pk, "c7c5", 0)
        game = move_game(self.white, game.pk, "e2e4", 0)
        self.assertEqual(game.moves, ["e2e4", "c7c5"])
        self.assertEqual(game.revision, 2)
        self.assertEqual(game.black_ms, self.game.black_ms + self.game.increment_ms)
        self.assertIsNone(game.premove)
        self.assertEqual(set_premove(self.black, game.pk, "c7c5", 0).moves, game.moves)

    def test_cancel_invalid_reply_and_conditional_capture(self):
        fen = "7k/3p4/8/4P3/8/8/8/K7 b - - 0 10"
        Game.objects.filter(pk=self.game.pk).update(start_fen=fen, fen=fen)
        for reply, expected in [(None, []), ("h8g8", ["h8g8"]), ("d7d5", ["d7d5", "e5d6"])]:
            with self.subTest(reply=reply):
                Game.objects.filter(pk=self.game.pk).update(fen=fen, moves=[], revision=0)
                game = set_premove(self.white, self.game.pk, "e5d6", 0)
                if reply:
                    game = move_game(self.black, game.pk, reply, 0)
                else:
                    game = set_premove(self.white, game.pk, None, 0)
                self.assertIsNone(game.premove)
                self.assertEqual(game.moves, expected)

    def test_stale_poll_can_play_once_and_only_with_normal_elapsed_time(self):
        game = move_game(self.white, self.game.pk, "e2e4", 0)
        Game.objects.filter(pk=game.pk).update(last_move_at=timezone.now() - timedelta(seconds=3))
        game = set_premove(self.black, game.pk, "e7e5", 0)
        self.assertLessEqual(game.black_ms, self.game.black_ms + game.increment_ms - 3000)
        self.assertEqual(game.moves, ["e2e4", "e7e5"])
        game = set_premove(self.black, game.pk, "c7c5", 0)
        self.assertEqual(game.moves, ["e2e4", "e7e5"])
        self.assertIsNone(game.premove)

    def test_captured_piece_and_new_check_discard_reply(self):
        for fen, pending, reply in [
            ("7k/8/8/8/8/1b6/R7/7K b - - 0 12", "a2a6", "b3a2"),
            ("7k/8/8/8/8/r7/4P3/4K3 b - - 0 12", "e2e4", "a3a1"),
        ]:
            with self.subTest(fen=fen):
                game = Game.objects.create(
                    mode="friend", white=self.white, black=self.black, start_fen=fen, fen=fen
                )
                set_premove(self.white, game.pk, pending, 0)
                game = move_game(self.black, game.pk, reply, 0)
                self.assertEqual(game.moves, [reply])
                self.assertIsNone(game.premove)

    def test_late_intent_also_consumes_the_opponents_next_premove(self):
        move_game(self.white, self.game.pk, "e2e4", 0)
        set_premove(self.white, self.game.pk, "g1f3", 1)
        game = set_premove(self.black, self.game.pk, "c7c5", 0)
        self.assertEqual(game.moves, ["e2e4", "c7c5", "g1f3"])
        self.assertIsNone(game.premove)

    def test_late_premove_is_not_sampled_as_a_deliberate_competitive_move(self):
        board = chess.Board()
        moves = (
            "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 "
            "a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7 b1d2 c8b7 a2a3"
        ).split()
        for move in moves:
            board.push_uci(move)
        Game.objects.filter(pk=self.game.pk).update(
            mode="rated",
            fen=board.fen(),
            moves=moves,
            revision=len(moves),
            last_move_at=timezone.now() - timedelta(seconds=5),
        )
        game = set_premove(self.black, self.game.pk, "a6a5", len(moves) - 1)
        self.assertEqual(game.moves[-1], "a6a5")
        self.assertFalse(FairPlaySample.objects.filter(game=game).exists())

    def test_castling_and_underpromotion(self):
        for fen, pending, reply in [
            ("r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1", "e1g1", "a8b8"),
            ("7k/P7/8/8/8/8/8/K7 b - - 0 8", "a7a8n", "h8h7"),
        ]:
            Game.objects.filter(pk=self.game.pk).update(start_fen=fen, fen=fen, moves=[], revision=0)
            set_premove(self.white, self.game.pk, pending, 0)
            self.assertEqual(move_game(self.black, self.game.pk, reply, 0).moves, [reply, pending])

    def test_permissions_wrong_piece_and_terminal_states(self):
        with self.assertRaises(PermissionDenied):
            set_premove(self.guest, self.game.pk, "e7e5", 0)
        for wrong in ("e2e4", "e7a2", "a", {}, "0000"):
            with self.assertRaises(ValidationError):
                set_premove(self.black, self.game.pk, wrong, 0)
        set_premove(self.black, self.game.pk, "e7e5", 0)
        self.assertIsNone(game_action(self.white, self.game.pk, "resign").premove)
        self.assertIsNone(set_premove(self.black, self.game.pk, "e7e5", 0).premove)
        for mode in ("computer", "local"):
            Game.objects.filter(pk=self.game.pk).update(mode=mode)
            with self.assertRaises(ValidationError):
                set_premove(self.black, self.game.pk, "e7e5", 0)


class FairPlayTests(TestCase):
    def setUp(self):
        self.white = Account.objects.create_user(username="white")
        self.black = Account.objects.create_user(username="black")
        self.superuser = Account.objects.create_user(username="moderator", is_staff=True, is_superuser=True)
        self.game = Game.objects.create(
            mode="tournament", white=self.white, black=self.black, last_move_at=timezone.now()
        )

    def test_live_engine_access_checks_seat_mode_and_unmaterialized_timeout(self):
        url = "/api/analysis/access/"
        self.assertIsNone(self.client.get(url).json()["game"])
        self.client.force_login(self.white)
        self.assertEqual(self.client.get(url).json()["game"], str(self.game.pk))
        with patch("apps.play.views.evaluate") as evaluate:
            self.assertEqual(
                self.client.post(
                    "/api/analysis/", {"fen": chess.STARTING_FEN}, content_type="application/json"
                ).status_code,
                400,
            )
            evaluate.assert_not_called()
            Game.objects.filter(pk=self.game.pk).update(last_move_at=timezone.now() - timedelta(seconds=61))
            self.assertIsNone(self.client.get(url).json()["game"])
            Game.objects.filter(pk=self.game.pk).update(mode="computer", last_move_at=timezone.now())
            evaluate.return_value = []
            self.assertEqual(
                self.client.post(
                    "/api/analysis/", {"fen": chess.STARTING_FEN}, content_type="application/json"
                ).status_code,
                200,
            )
        self.client.force_login(self.superuser)
        self.assertIsNone(self.client.get(url).json()["game"])

    def test_normal_move_is_sampled_but_opening_and_premove_are_excluded(self):
        game = self.game
        opening = "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5".split()
        for i, uci in enumerate(opening):
            game = move_game(self.black if i % 2 else self.white, game.pk, uci, game.revision)
        self.assertFalse(FairPlaySample.objects.exists())
        set_premove(self.black, game.pk, "d7d6", 12)
        game = move_game(self.white, game.pk, "a4b3", game.revision)
        self.assertEqual(game.moves[-2:], ["a4b3", "d7d6"])
        sample = FairPlaySample.objects.get()
        self.assertEqual(
            (sample.ply, sample.move, sample.white, sample.outcome), (13, "a4b3", True, "pending")
        )

    def test_background_worker_classifies_without_changing_game_or_rating(self):
        sample = FairPlaySample.objects.create(
            game=self.game, white=True, fen=chess.STARTING_FEN, move="e2e4", ply=13
        )

        def line(cp, uci):
            return {
                "score": chess.engine.PovScore(chess.engine.Cp(cp), chess.WHITE),
                "pv": [chess.Move.from_uci(uci)],
            }

        process = Mock()
        for runner_up in (55, -400):
            process.analyse.return_value = [line(60, "e2e4"), line(runner_up, "d2d4")]
            self.assertEqual(classify_sample(sample, process), "skip")
        process.analyse.return_value = [line(60, "e2e4"), line(10, "d2d4")]
        self.assertTrue(score_next_sample(process))
        self.assertFalse(score_next_sample(process))
        sample.refresh_from_db()
        self.assertEqual(sample.outcome, "match")
        self.game.refresh_from_db()
        self.assertEqual((self.game.status, self.game.revision, self.game.moves), ("active", 0, []))
        self.white.refresh_from_db()
        self.assertEqual(self.white.play_rating, 1200)

    def test_review_is_private_per_player_and_requires_a_repeated_signal(self):
        url = "/api/admin/fair-play/"
        ack = f"{url}{self.game.pk}/review/"
        FairPlaySample.objects.bulk_create(
            [
                FairPlaySample(
                    game=self.game,
                    ply=i,
                    white=i % 2 == 1,
                    fen=chess.STARTING_FEN,
                    move="e2e4",
                    outcome="match" if i % 2 else "other",
                )
                for i in range(1, 19)
            ]
        )
        for user in (None, self.white):
            if user:
                self.client.force_login(user)
            self.assertEqual(self.client.get(url).status_code, 403)
            self.assertEqual(
                self.client.post(ack, {"side": "white"}, content_type="application/json").status_code, 403
            )
        self.client.force_login(self.superuser)
        self.assertEqual(self.client.get(url).json()["cases"], [])
        FairPlaySample.objects.create(
            game=self.game, white=True, fen=chess.STARTING_FEN, move="g1f3", ply=19, outcome="other"
        )
        (case,) = self.client.get(url).json()["cases"]
        self.assertEqual((case["checked"], case["matched"], case["side"]), (10, 9, "white"))
        for _ in range(2):
            self.assertEqual(
                self.client.post(ack, {"side": "white"}, content_type="application/json").status_code, 204
            )
        self.assertEqual(self.client.get(url).json()["cases"], [])
        self.assertEqual(FairPlayReview.objects.get().reviewer, self.superuser)
