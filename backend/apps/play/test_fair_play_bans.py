import random
from contextlib import nullcontext
from datetime import timedelta
from unittest.mock import Mock, patch

import chess
from django.core.management import call_command
from django.test import TestCase, TransactionTestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Account

from .fair_play import sample_move
from .fair_play_bans import BAN_DURATION, check_auto_bans, issue_if_confirmed
from .models import (
    FairPlayBan,
    FairPlayReview,
    FairPlaySample,
    Game,
    MatchTicket,
    Tournament,
    TournamentEntry,
)
from .services import settle_banned_players
from .tournament_state import settle_banned_entries, start_round


def sampled_games(player, opponents, *, verification="match"):
    """Synthetic server observations for policy tests. Engine classification is tested separately."""
    games = []
    for index, opponent in enumerate(opponents):
        white = index % 2 == 0
        game = Game.objects.create(
            white=player if white else opponent,
            black=opponent if white else player,
            mode="rated" if white else "tournament",
            status="finished",
        )
        rng = random.Random(74 + index)
        board = chess.Board()
        samples = []
        moves = []
        while len(samples) < 12:
            move = rng.choice(list(board.legal_moves))
            if (
                len(moves) >= 22
                and board.turn == white
                and not board.is_check()
                and board.legal_moves.count() >= 5
            ):
                samples.append(
                    FairPlaySample(
                        game=game,
                        white=white,
                        ply=len(moves) + 1,
                        fen=board.fen(),
                        move=move.uci(),
                        think_ms=4950 + rng.randint(0, 100),
                        outcome="match",
                        verification=verification,
                    )
                )
            board.push(move)
            moves.append(move.uci())
        game.moves, game.fen = moves, board.fen()
        game.save(update_fields=["moves", "fen"])
        FairPlaySample.objects.bulk_create(samples)
        games.append(game)
    return games


class AutomaticWorkerTests(TransactionTestCase):
    def test_worker_issues_once_with_dated_evidence_from_both_colors(self):
        # The standalone worker recycles database connections between batches.
        player = Account.objects.create_user(username="worker-player")
        opponents = [Account.objects.create_user(username=f"worker-opponent-{n}") for n in range(3)]
        games = sampled_games(player, opponents)
        call_command("run_fair_play", "--once", verbosity=0)
        call_command("run_fair_play", "--once", verbosity=0)
        ban = FairPlayBan.objects.get()
        self.assertEqual(ban.user_id, player.pk)
        self.assertEqual(ban.expires_at - ban.issued_at, BAN_DURATION)
        self.assertEqual(
            (ban.evidence["matched"], ban.evidence["regular"], ban.evidence["opponents"]), (36, 36, 3)
        )
        self.assertEqual({g["game"] for g in ban.evidence["games"]}, {str(g.pk) for g in games})
        self.assertFalse(issue_if_confirmed(player.pk))


class AutomaticDecisionTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.player = Account.objects.create_user(username="tested-player")
        cls.opponents = [Account.objects.create_user(username=f"opponent-{n}") for n in range(3)]
        cls.games = sampled_games(cls.player, cls.opponents)

    def test_slow_verification_can_resume_and_can_veto_the_entire_decision(self):
        FairPlaySample.objects.all().update(verification=None)
        heartbeat = Mock()
        with patch("apps.play.fair_play_bans.classify_sample", return_value="other") as classify:
            self.assertTrue(check_auto_bans(heartbeat, lambda: nullcontext(Mock())))
            self.assertEqual(classify.call_count, 8)
            self.assertEqual(classify.call_args.kwargs, {"nodes": 180000})
            self.assertEqual(heartbeat.call_count, 8)
            self.assertFalse(FairPlayBan.objects.exists())
            for _ in range(4):
                check_auto_bans(heartbeat, lambda: nullcontext(Mock()))
            self.assertEqual(classify.call_count, 36)
        self.assertFalse(FairPlayBan.objects.exists())

    def test_perfect_moves_without_consistent_timing_stay_in_manual_review(self):
        sample_ids = list(FairPlaySample.objects.order_by("pk").values_list("pk", flat=True))
        FairPlaySample.objects.filter(pk__in=sample_ids[::2]).update(think_ms=12500)
        self.assertIsNone(issue_if_confirmed(self.player.pk))
        FairPlaySample.objects.all().update(think_ms=None)
        self.assertIsNone(issue_if_confirmed(self.player.pk))

    def test_independent_opponents_and_competitive_games_required(self):
        last = self.games[-1]
        for update in ({"black": self.opponents[0]}, {"mode": "friend"}, {"initial_ms": 60000}):
            with self.subTest(update=update):
                Game.objects.filter(pk=last.pk).update(**update)
                self.assertIsNone(issue_if_confirmed(self.player.pk))
                Game.objects.filter(pk=last.pk).update(
                    black=self.opponents[-1], mode="rated", initial_ms=600000
                )
        self.opponents[-1].is_guest = True
        self.opponents[-1].save(update_fields=["is_guest"])
        self.assertIsNone(issue_if_confirmed(self.player.pk))

    def test_repeated_positions_and_unfinished_checks_do_not_count(self):
        first, second = FairPlaySample.objects.order_by("pk")[:2]
        for update in (
            {"fen": first.fen.rsplit(" ", 2)[0] + " 23 52"},
            {"verification": None},
            {"outcome": "pending"},
            {"verification": "other"},
            {"verification": "skip"},
        ):
            with self.subTest(update=update):
                FairPlaySample.objects.filter(pk=second.pk).update(**update)
                self.assertIsNone(issue_if_confirmed(self.player.pk))
                FairPlaySample.objects.filter(pk=second.pk).update(
                    fen=second.fen, verification="match", outcome="match"
                )

    def test_reviewed_games_and_obsolete_evidence_do_not_trigger(self):
        game = self.games[0]
        review = FairPlayReview.objects.create(game=game, white=False, reviewer=self.opponents[0])
        review.white = True
        review.save()
        self.assertIsNone(issue_if_confirmed(self.player.pk))
        review.delete()
        Game.objects.filter(pk=game.pk).update(created_at=timezone.now() - timedelta(days=31))
        self.assertIsNone(issue_if_confirmed(self.player.pk))

    def test_recent_contrary_evidence_is_included(self):
        game = Game.objects.create(white=self.player, black=self.opponents[0], mode="rated")
        FairPlaySample.objects.create(
            game=game,
            white=True,
            ply=35,
            move="g1f3",
            fen=chess.STARTING_FEN,
            think_ms=5000,
            outcome="other",
            verification="other",
        )
        self.assertIsNone(issue_if_confirmed(self.player.pk))

    def test_only_competitive_timed_deliberate_moves_have_a_measured_duration(self):
        now = timezone.now()
        game = self.games[0]
        board, move = chess.Board(), chess.Move.from_uci("e2e4")
        for i, (mode, elapsed, clock, expected) in enumerate(
            [
                ("rated", 5, 90000, 5000),
                ("tournament", 7, 90000, 7000),
                ("friend", 5, 90000, None),
                ("rated", 5, 34000, None),
                ("rated", -1, 90000, None),
            ]
        ):
            game.mode, game.last_move_at, game.white_ms = mode, now - timedelta(seconds=elapsed), clock
            game.moves = ["e2e4"] * (76 + i)
            sample_move(game, board, move, now)
            self.assertEqual(FairPlaySample.objects.get(game=game, ply=77 + i).think_ms, expected)


class LivePlayRestrictionTests(TestCase):
    def setUp(self):
        self.player = Account.objects.create_user(username="restricted")
        self.opponents = [Account.objects.create_user(username=f"other-{n}") for n in range(3)]
        self.moderator = Account.objects.create_superuser(username="reviewer", email="test@example.org")
        self.evidence_games = sampled_games(self.player, self.opponents)
        self.ban = issue_if_confirmed(self.player.pk)
        self.api = APIClient()
        self.api.force_authenticate(self.player)
        self.admin_url = "/api/admin/fair-play/"
        self.lift_url = f"{self.admin_url}bans/{self.ban.pk}/lift/"

    def test_ban_blocks_online_seats_and_allows_practice_spectating_and_profile(self):
        ids = self.api.get("/api/session/").json()["user"]
        self.assertTrue(ids["live_play_until"])
        for mode in ("computer", "local"):
            response = self.api.post("/api/games/", {"mode": mode, "color": "white"}, format="json")
            self.assertEqual(response.status_code, 201)
        for url, data in (
            ("/api/games/", {"mode": "friend"}),
            ("/api/matchmaking/", {}),
            ("/api/tournaments/", {"title": "Open Cup"}),
        ):
            response = self.api.post(url, data, format="json")
            self.assertEqual(response.status_code, 403)
            self.assertIn("Toshkent", str(response.data))
        tournament = Tournament.objects.create(owner=self.opponents[0], title="Weekly Open")
        self.assertEqual(self.api.get(f"/api/tournaments/{tournament.pk}/").status_code, 200)
        self.assertEqual(self.api.post(f"/api/tournaments/{tournament.pk}/").status_code, 403)
        invite = Game.objects.create(mode="friend", status="waiting", white=self.opponents[0])
        self.assertEqual(self.api.post(f"/api/games/{invite.pk}/join/").status_code, 403)
        read = self.api.get(f"/api/games/{invite.pk}/")
        self.assertEqual(read.status_code, 200)
        self.assertNotIn("evidence", read.json())

    def test_existing_ticket_invite_and_premove_cannot_continue_after_ban(self):
        user = self.opponents[0]
        MatchTicket.objects.create(user=self.player, initial_ms=600000, increment_ms=5000)
        self.api.force_authenticate(user)
        self.assertTrue(self.api.post("/api/matchmaking/", {}, format="json").json()["waiting"])
        invite = Game.objects.create(mode="friend", status="waiting", black=self.player)
        self.assertEqual(self.api.post(f"/api/games/{invite.pk}/join/").json()["status"], "finished")
        game = Game.objects.create(
            mode="rated",
            rated=True,
            white=user,
            black=self.player,
            premove="e7e5",
            last_move_at=timezone.now(),
        )
        payload = self.api.post(
            f"/api/games/{game.pk}/move/", {"move": "e2e4", "revision": 0}, format="json"
        ).json()
        self.assertEqual(
            (payload["termination"], payload["moves"], payload["result"]), ("fair_play", [], "*")
        )
        self.api.force_authenticate(self.player)
        reply = self.api.post(f"/api/games/{game.pk}/premove/", {"move": "e7e5", "ply": 0}, format="json")
        self.assertEqual(reply.json()["status"], "finished")
        settle_banned_players()
        game.refresh_from_db()
        self.assertIsNone(game.premove)
        self.assertFalse(game.ratings_applied)
        self.assertFalse(MatchTicket.objects.filter(user=self.player).exists())
        self.assertEqual(
            Game.objects.filter(pk__in=[g.pk for g in self.evidence_games], termination="").count(), 3
        )

    def test_tournament_pairings_withdrawals_and_active_game_results(self):
        tournament = Tournament.objects.create(owner=self.opponents[0], title="Rounds")
        for player in [self.player, *self.opponents]:
            TournamentEntry.objects.create(tournament=tournament, user=player)
        self.assertTrue(start_round(tournament))
        self.assertFalse(tournament.entries.filter(user=self.player).exists())
        self.assertFalse(tournament.games.filter(white=self.player).exists())
        self.assertFalse(tournament.games.filter(black=self.player).exists())
        entry = TournamentEntry.objects.create(tournament=tournament, user=self.player)
        game = Game.objects.create(
            tournament=tournament, mode="tournament", white=self.player, black=self.opponents[0]
        )
        settle_banned_players()
        settle_banned_entries()
        game.refresh_from_db()
        entry.refresh_from_db()
        self.assertEqual((game.status, game.result), ("finished", "0-1"))
        self.assertTrue(entry.withdrawn)

    def test_only_superuser_can_inspect_and_lift_and_old_evidence_cannot_reban(self):
        for account in (None, self.player, Account.objects.create_user(username="staff", is_staff=True)):
            self.api.force_authenticate(account)
            self.assertEqual(self.api.get(self.admin_url).status_code, 403)
            self.assertEqual(self.api.post(self.lift_url).status_code, 403)
        self.api.force_authenticate(self.moderator)
        data = self.api.get(self.admin_url).json()
        self.assertEqual([row["id"] for row in data["bans"]], [self.ban.pk])
        self.assertEqual(data["cases"], [])
        self.assertEqual(len(data["bans"][0]["evidence"]["games"][0]["positions"]), 12)
        self.assertEqual(self.api.post(self.lift_url).status_code, 204)
        self.assertEqual(self.api.post(self.lift_url).status_code, 204)
        self.ban.refresh_from_db()
        self.assertEqual(self.ban.lifted_by, self.moderator)
        self.assertFalse(self.api.get(self.admin_url).json()["bans"])
        self.assertIsNone(issue_if_confirmed(self.player.pk))
        self.api.force_authenticate(self.player)
        self.assertIsNone(self.api.get("/api/session/").json()["user"]["live_play_until"])
        self.assertEqual(self.api.post("/api/games/", {"mode": "friend"}, format="json").status_code, 201)
        sampled_games(self.player, self.opponents)
        self.assertIsNotNone(issue_if_confirmed(self.player.pk))

    def test_expiry_restores_play_without_reusing_previous_games(self):
        expiry = timezone.now() - timedelta(minutes=1)
        FairPlayBan.objects.filter(pk=self.ban.pk).update(issued_at=expiry - BAN_DURATION, expires_at=expiry)
        Game.objects.filter(pk__in=[g.pk for g in self.evidence_games]).update(
            created_at=expiry - timedelta(days=8)
        )
        self.assertIsNone(issue_if_confirmed(self.player.pk))
        self.assertIsNone(self.api.get("/api/session/").json()["user"]["live_play_until"])
        self.assertTrue(self.api.post("/api/matchmaking/", {}, format="json").json()["waiting"])
