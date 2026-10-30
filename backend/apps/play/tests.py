from datetime import timedelta
from unittest.mock import patch

import chess
from django.test import TestCase
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import Account

from .models import MatchTicket
from .services import (
    create_game,
    expire_clock,
    export_pgn,
    find_match,
    game_action,
    join_game,
    move_game,
    parse_pgn,
)


class PlayTests(TestCase):
    def setUp(self):
        self.white = Account.objects.create_user(username="white", first_name="Oq")
        self.black = Account.objects.create_user(username="black", first_name="Qora")
        self.other = Account.objects.create_user(username="spectator")
        self.game = create_game(self.white, {"mode": "friend", "color": "white"})
        join_game(self.black, self.game.pk)
        self.game.refresh_from_db()

    def test_friend_game_waits_without_spending_clock_until_join(self):
        game = create_game(self.white, {"mode": "friend", "color": "black", "minutes": 5})
        self.assertEqual(game.status, "waiting")
        self.assertIsNone(game.last_move_at)
        joined = join_game(self.black, game.id)
        self.assertEqual(joined.white_id, self.black.pk)
        self.assertEqual(joined.status, "active")

    def test_game_detail_accepts_unoccupied_and_computer_sides(self):
        self.client.force_login(self.white)
        for mode in ("friend", "local", "computer"):
            with self.subTest(mode=mode):
                game = create_game(self.white, {"mode": mode, "color": "white"})
                response = self.client.get(f"/api/games/{game.pk}/")
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["id"], str(game.pk))

    def test_owner_cannot_join_opposite_side_and_third_person_cannot_join(self):
        game = create_game(self.white, {"mode": "friend", "color": "white"})
        joined = join_game(self.white, game.id)
        self.assertIsNone(joined.black_id)
        with self.assertRaises(ValidationError):
            join_game(self.other, self.game.id)

    def test_player_cannot_move_out_of_turn_or_for_another_game(self):
        with self.assertRaises(ValidationError):
            move_game(self.black, self.game.id, "e7e5", 0)
        with self.assertRaises(PermissionDenied):
            move_game(self.other, self.game.id, "e2e4", 0)

    def test_illegal_move_and_stale_revision_do_not_change_game(self):
        with self.assertRaises(ValidationError):
            move_game(self.white, self.game.id, "e2e5", 0)
        moved = move_game(self.white, self.game.id, "e2e4", 0)
        self.assertEqual(moved.moves, ["e2e4"])
        with self.assertRaises(ValidationError):
            move_game(self.black, self.game.id, "e7e5", 0)
        moved = move_game(self.black, self.game.id, "e7e5", 1)
        self.assertEqual(moved.revision, 2)

    def test_clock_uses_server_elapsed_time_and_increment(self):
        self.game.last_move_at = timezone.now() - timedelta(seconds=8)
        self.game.save()
        moved = move_game(self.white, self.game.id, "e2e4", 0)
        self.assertLessEqual(moved.white_ms, 597100)
        self.assertGreater(moved.white_ms, 596000)
        self.assertEqual(moved.black_ms, 600000)

    def test_timeout_is_persisted_even_when_move_arrives_late(self):
        self.game.white_ms = 1000
        self.game.last_move_at = timezone.now() - timedelta(seconds=2)
        self.game.save()
        self.client.force_login(self.white)
        response = self.client.post(
            f"/api/games/{self.game.id}/move/",
            {"move": "e2e4", "revision": 0},
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.game.refresh_from_db()
        self.assertEqual(self.game.result, "0-1")
        self.assertEqual(self.game.termination, "time")
        self.assertEqual(self.game.moves, [])

    def test_timeout_is_draw_if_opponent_cannot_mate(self):
        fen = "7k/8/8/8/8/8/8/R3K3 w - - 0 1"
        self.game.start_fen = self.game.fen = fen
        self.game.white_ms = 1
        self.game.last_move_at = timezone.now() - timedelta(seconds=1)
        self.game.save()
        expire_clock(self.game)
        self.assertEqual(self.game.result, "1/2-1/2")

    def test_local_game_allows_both_colors_without_running_clock(self):
        game = create_game(self.white, {"mode": "local"})
        game = move_game(self.white, game.id, "e2e4", 0)
        game = move_game(self.white, game.id, "e7e5", 1)
        self.assertEqual(game.white_ms, 600000)
        self.assertEqual(game.black_ms, 600000)

    @patch("apps.play.services.computer_move", return_value=chess.Move.from_uci("e7e5"))
    def test_computer_reply_is_a_real_recorded_legal_move(self, engine):
        game = create_game(self.white, {"mode": "computer", "color": "white", "level": 2})
        game = move_game(self.white, game.id, "e2e4", 0)
        self.assertEqual(game.moves, ["e2e4", "e7e5"])
        self.assertEqual(game.revision, 2)
        engine.assert_called_once()

    @patch("apps.play.services.computer_move", return_value=chess.Move.from_uci("d2d4"))
    def test_black_player_gets_computer_opening(self, engine):
        game = create_game(self.white, {"mode": "computer", "color": "black"})
        self.assertEqual(game.moves, ["d2d4"])
        self.assertEqual(game.black_id, self.white.pk)

    def test_promotion_requires_legal_choice(self):
        fen = "7k/P7/8/8/8/8/8/4K3 w - - 0 1"
        self.game.start_fen = self.game.fen = fen
        self.game.save()
        with self.assertRaises(ValidationError):
            move_game(self.white, self.game.id, "a7a8", 0)
        result = move_game(self.white, self.game.id, "a7a8q", 0)
        self.assertEqual(chess.Board(result.fen).piece_at(chess.A8), chess.Piece(chess.QUEEN, chess.WHITE))

    def test_draw_needs_opponent_acceptance(self):
        game_action(self.white, self.game.id, "offer_draw")
        with self.assertRaises(ValidationError):
            game_action(self.white, self.game.id, "accept_draw")
        game = game_action(self.black, self.game.id, "accept_draw")
        self.assertEqual(game.result, "1/2-1/2")

    def test_actions_and_terminal_results_advance_revision_for_polling_clients(self):
        original = self.game.revision
        game = game_action(self.white, self.game.id, "offer_draw")
        self.assertGreater(game.revision, original)
        offered = game.revision
        game = game_action(self.black, self.game.id, "accept_draw")
        self.assertGreater(game.revision, offered)
        ended = game.revision
        self.assertEqual(game_action(self.white, game.id, "resign").revision, ended)

    def test_checkmate_finishes_game_and_ratings_apply_once(self):
        self.game.rated = True
        self.game.save()
        game = self.game
        for player, move in [
            (self.white, "f2f3"),
            (self.black, "e7e5"),
            (self.white, "g2g4"),
            (self.black, "d8h4"),
        ]:
            game = move_game(player, game.id, move, game.revision)
        self.assertEqual(game.result, "0-1")
        self.assertEqual(game.termination, "checkmate")
        self.white.refresh_from_db()
        self.assertLess(self.white.play_rating, 1200)
        saved_rating = self.white.play_rating
        game_action(self.white, game.id, "resign")
        self.white.refresh_from_db()
        self.assertEqual(self.white.play_rating, saved_rating)

    def test_export_import_roundtrip_keeps_moves(self):
        game = move_game(self.white, self.game.id, "e2e4", 0)
        parsed = parse_pgn(export_pgn(game))
        self.assertEqual(parsed["moves"], game.moves)
        self.assertEqual(parsed["headers"]["White"], "Oq")

    def test_local_export_labels_the_human_side_correctly(self):
        game = create_game(self.white, {"mode": "local"})
        parsed = parse_pgn(export_pgn(game))
        self.assertEqual(parsed["headers"]["Black"], "Qora tomon")

    def test_bad_pgn_is_rejected(self):
        for text in ("", "1. e4 e5 2. Qh8", "a" * 100001):
            with self.assertRaises(ValidationError):
                parse_pgn(text)

    def test_matchmaking_pairs_different_users_with_same_clock(self):
        self.assertIsNone(find_match(self.white, {"minutes": 5, "increment": 3}))
        game = find_match(self.black, {"minutes": 5, "increment": 3})
        self.assertIsNotNone(game)
        self.assertEqual({game.white_id, game.black_id}, {self.white.id, self.black.id})
        self.assertEqual(MatchTicket.objects.filter(game=game).count(), 2)
        self.assertEqual(find_match(self.white, {"minutes": 5, "increment": 3}).id, game.id)

    def test_guest_cannot_enter_rated_queue(self):
        guest = Account.objects.create_user(username="guest", is_guest=True)
        with self.assertRaises(ValidationError):
            find_match(guest, {})

    def test_malformed_numeric_settings_return_validation_errors(self):
        self.client.force_login(self.white)
        for value in (None, [], {}, "abc", 1.5, True):
            for path, body in (
                ("/api/games/", {"mode": "local", "minutes": value}),
                ("/api/games/", {"mode": "local", "level": value}),
                ("/api/tournaments/", {"title": "Test cup", "rounds": value}),
            ):
                with self.subTest(path=path, body=body):
                    response = self.client.post(path, body, content_type="application/json")
                    self.assertEqual(response.status_code, 400, response.content)
            response = self.client.patch(
                "/api/preferences/", {"daily_goal": value}, content_type="application/json"
            )
            self.assertEqual(response.status_code, 400, response.content)

    def test_analysis_rejects_invalid_board_and_requires_session(self):
        self.assertEqual(
            self.client.post(
                "/api/analysis/", {"fen": chess.STARTING_FEN}, content_type="application/json"
            ).status_code,
            403,
        )
        self.client.force_login(self.white)
        self.assertEqual(
            self.client.post(
                "/api/analysis/", {"fen": "8/8/8/8/8/8/8/8 w - - 0 1"}, content_type="application/json"
            ).status_code,
            400,
        )
