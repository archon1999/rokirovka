from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier
from unittest import skipUnless

from django.db import close_old_connections, connection, connections
from django.test import TransactionTestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Account

from .fair_play_bans import issue_if_confirmed
from .models import FairPlayBan, Game, Tournament, TournamentEntry
from .services import settle_banned_players
from .test_fair_play_bans import sampled_games
from .tournament_state import tick_tournaments


@skipUnless(connection.vendor == "postgresql", "PostgreSQL row-lock integration tests")
class TournamentConcurrencyTests(TransactionTestCase):
    def setUp(self):
        self.users = [Account.objects.create_user(username=f"concurrent-{i}") for i in range(10)]
        self.owner = self.users[0]
        self.tournament = Tournament.objects.create(
            owner=self.owner, title="Concurrent Cup", rounds=3, max_players=4, auto_rounds=True
        )
        self.url = f"/api/tournaments/{self.tournament.pk}/"

    def concurrently(self, jobs):
        gate = Barrier(len(jobs))

        def run(job):
            close_old_connections()
            try:
                gate.wait(timeout=15)
                return job()
            finally:
                # Thread-local connections outlive their requests when CONN_MAX_AGE
                # is enabled. Close them before the test database is destroyed.
                connections.close_all()

        with ThreadPoolExecutor(max_workers=len(jobs)) as executor:
            futures = [executor.submit(run, job) for job in jobs]
            return [future.result(timeout=30) for future in futures]

    def request(self, user, path, data=None, method="post"):
        client = APIClient()
        client.force_authenticate(user)
        response = getattr(client, method)(path, data or {}, format="json")
        return response.status_code

    def fill(self):
        TournamentEntry.objects.bulk_create(
            [TournamentEntry(tournament=self.tournament, user=user) for user in self.users[:4]]
        )

    def test_simultaneous_joins_cannot_overfill_the_field(self):
        results = self.concurrently(
            [lambda user=user: self.request(user, self.url) for user in self.users[1:9]]
        )
        self.assertEqual(results.count(200), 4)
        self.assertEqual(results.count(400), 4)
        self.assertEqual(self.tournament.entries.count(), 4)

    def test_repeated_concurrent_join_creates_one_entry(self):
        results = self.concurrently([lambda: self.request(self.users[1], self.url)] * 4)
        self.assertEqual(results, [200] * 4)
        self.assertEqual(self.tournament.entries.count(), 1)

    def test_concurrent_start_creates_one_round_and_unique_seats(self):
        self.fill()
        results = self.concurrently(
            [lambda: self.request(self.owner, self.url + "advance/", {"expected_round": 0})] * 4
        )
        self.assertEqual(results, [200] * 4)
        self.tournament.refresh_from_db()
        self.assertEqual(self.tournament.current_round, 1)
        games = list(self.tournament.games.all())
        self.assertEqual(len(games), 2)
        self.assertEqual(len({user for game in games for user in (game.white_id, game.black_id)}), 4)

    def test_concurrent_workers_and_online_admission_apply_one_ban(self):
        player = self.users[0]
        sampled_games(player, self.users[1:4])
        results = self.concurrently(
            [
                lambda: bool(issue_if_confirmed(player.pk)),
                lambda: bool(issue_if_confirmed(player.pk)),
                lambda: self.request(player, "/api/games/", {"mode": "friend", "color": "white"}),
            ]
        )
        self.assertCountEqual(results[:2], [True, False])
        self.assertIn(results[2], (201, 403))
        self.assertEqual(FairPlayBan.objects.filter(user=player).count(), 1)
        settle_banned_players()
        self.assertFalse(Game.objects.filter(white=player, status="waiting").exists())
        self.assertEqual(self.request(player, "/api/games/", {"mode": "friend"}), 403)

    def test_multiple_workers_start_a_scheduled_round_once(self):
        self.fill()
        Tournament.objects.filter(pk=self.tournament.pk).update(
            starts_at=timezone.now() - timedelta(seconds=1)
        )
        self.concurrently([tick_tournaments] * 4)
        self.tournament.refresh_from_db()
        self.assertEqual(self.tournament.current_round, 1)
        self.assertEqual(self.tournament.games.count(), 2)

    def test_premove_and_opponent_move_commit_once_in_either_order(self):
        white, black = self.users[:2]
        game = Game.objects.create(mode="friend", white=white, black=black, last_move_at=timezone.now())
        path = f"/api/games/{game.pk}/"
        results = self.concurrently(
            [
                lambda: self.request(white, path + "move/", {"move": "e2e4", "revision": 0}),
                lambda: self.request(black, path + "premove/", {"move": "c7c5", "ply": 0}),
            ]
        )
        self.assertEqual(results, [200, 200])
        game.refresh_from_db()
        self.assertEqual(game.moves, ["e2e4", "c7c5"])
        self.assertIsNone(game.premove)
        self.assertEqual(game.revision, 2)

    def test_duplicate_moves_and_cancellation_do_not_deadlock_or_overwrite_results(self):
        self.fill()
        self.assertEqual(self.request(self.owner, self.url + "advance/", {"expected_round": 0}), 200)
        game = self.tournament.games.first()
        Game.objects.filter(pk=game.pk).update(last_move_at=timezone.now() - timedelta(seconds=1))
        results = self.concurrently(
            [lambda: self.request(game.white, f"/api/games/{game.pk}/move/", {"move": "e2e4", "revision": 0})]
            * 4
        )
        self.assertEqual(results.count(200), 1)
        game.refresh_from_db()
        self.assertEqual(game.moves, ["e2e4"])
        self.concurrently(
            [
                lambda: self.request(self.owner, self.url + "cancel/"),
                lambda: self.request(game.black, f"/api/games/{game.pk}/action/", {"action": "resign"}),
                tick_tournaments,
            ]
        )
        self.tournament.refresh_from_db()
        self.assertEqual(self.tournament.status, "cancelled")
        self.assertFalse(self.tournament.games.filter(status="active").exists())
        game.refresh_from_db()
        self.assertIn(game.result, ("1-0", "*"))
