import importlib
import io
from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

from django.apps import apps
from django.core.management import call_command
from django.test import SimpleTestCase, TestCase, TransactionTestCase
from django.utils import timezone

from apps.accounts.models import Account

from .models import Game, Tournament, TournamentEntry
from .services import expire_clock, game_action
from .tournament_pairing import pair_round
from .tournament_state import standings, tick_tournaments


class PairingTests(SimpleTestCase):
    def test_global_matching_avoids_the_greedy_dead_end(self):
        entries = [SimpleNamespace(user_id=i, byes=0) for i in range(1, 5)]
        ranking = [{"user_id": i, "points": 0} for i in range(1, 5)]
        games = [
            SimpleNamespace(pk=i, round=1, white_id=a, black_id=b)
            for i, (a, b) in enumerate([(1, 4), (2, 3), (3, 4)])
        ]
        pairs, byes = pair_round(entries, ranking, games, 2)
        self.assertEqual({frozenset(pair) for pair in pairs}, {frozenset((1, 3)), frozenset((2, 4))})
        self.assertEqual(byes, [])

    def test_pairing_supports_128_players_without_repeats_or_duplicate_seats(self):
        for count in (4, 5, 8, 16, 64, 128):
            with self.subTest(players=count):
                entries = [SimpleNamespace(user_id=i, byes=0) for i in range(1, count + 1)]
                ranking = [{"user_id": i, "points": 0} for i in range(1, count + 1)]
                played, history = set(), []
                for number in range(1, min(5, count - 1) + 1):
                    pairs, byes = pair_round(entries, ranking, history, number)
                    seated = [user for pair in pairs for user in pair] + byes
                    self.assertEqual(len(seated), count)
                    self.assertEqual(len(set(seated)), count)
                    for white, black in pairs:
                        key = frozenset((white, black))
                        self.assertNotIn(key, played)
                        played.add(key)
                        history.append(
                            SimpleNamespace(pk=len(history), round=number, white_id=white, black_id=black)
                        )
                    for entry in entries:
                        if entry.user_id in byes:
                            entry.byes += 1

    def test_all_available_games_are_exhausted_in_a_small_field(self):
        entries = [SimpleNamespace(user_id=i, byes=0) for i in (1, 2)]
        ranking = [{"user_id": i, "points": 0} for i in (1, 2)]
        game = SimpleNamespace(pk=1, round=1, white_id=1, black_id=2)
        self.assertIsNone(pair_round(entries, ranking, [game], 2))

    def test_equal_score_groups_are_paired_together(self):
        entries = [SimpleNamespace(user_id=i, byes=0) for i in range(1, 9)]
        ranking = [{"user_id": i, "points": 1 if i <= 4 else 0} for i in range(1, 9)]
        pairs, byes = pair_round(entries, ranking, [], 2)
        self.assertEqual(byes, [])
        self.assertTrue(all((a <= 4) == (b <= 4) for a, b in pairs))

    def test_odd_field_rotates_byes_and_balances_colors(self):
        entries = [SimpleNamespace(user_id=i, byes=0) for i in range(1, 6)]
        ranking = [{"user_id": i, "points": 0} for i in range(1, 6)]
        history, colors = [], {i: [] for i in range(1, 6)}
        for number in range(1, 6):
            pairs, byes = pair_round(entries, ranking, history, number)
            self.assertEqual(len(byes), 1)
            for entry in entries:
                if entry.user_id in byes:
                    self.assertEqual(entry.byes, 0)
                    entry.byes += 1
            for white, black in pairs:
                colors[white].append(1)
                colors[black].append(-1)
                history.append(SimpleNamespace(pk=len(history), round=number, white_id=white, black_id=black))
        self.assertEqual([entry.byes for entry in entries], [1] * 5)
        self.assertTrue(all(abs(sum(history)) <= 2 for history in colors.values()))


class TournamentLifecycleTests(TestCase):
    def setUp(self):
        self.users = [
            Account.objects.create_user(
                username=f"lifecycle-{i}", first_name=f"Player {i}", play_rating=1600 - i * 10
            )
            for i in range(6)
        ]
        self.owner = self.users[0]
        self.client.force_login(self.owner)
        response = self.client.post(
            "/api/tournaments/",
            {"title": "Lifecycle Cup", "rounds": 3, "round_interval": 5},
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 201)
        self.pk = response.json()["id"]
        self.url = f"/api/tournaments/{self.pk}/"
        for user in self.users[1:4]:
            self.client.force_login(user)
            self.assertEqual(self.client.post(self.url).status_code, 200)
        self.client.force_login(self.owner)

    def start(self, **data):
        return self.client.post(self.url + "advance/", data, content_type="application/json")

    def finish_round(self, draw=False):
        for game in Game.objects.filter(tournament_id=self.pk, status="active"):
            if draw:
                game_action(game.white, game.pk, "offer_draw")
                game_action(game.black, game.pk, "accept_draw")
            else:
                game_action(game.black, game.pk, "resign")

    def test_automatic_rounds_and_finish_work_without_any_browser_request(self):
        self.start()
        for number in range(1, 4):
            self.assertEqual(Tournament.objects.get(pk=self.pk).current_round, number)
            self.finish_round()
            tick_tournaments()
            tournament = Tournament.objects.get(pk=self.pk)
            if number < 3:
                self.assertIsNotNone(tournament.next_round_at)
                with patch(
                    "django.utils.timezone.now", return_value=tournament.next_round_at + timedelta(seconds=1)
                ):
                    tick_tournaments()
            else:
                self.assertEqual(tournament.status, "finished")
                self.assertIsNotNone(tournament.finished_at)
        self.assertEqual(sum(entry.points for entry in tournament.entries.all()), 6)

    def test_manual_round_waits_for_the_owner(self):
        Tournament.objects.filter(pk=self.pk).update(auto_rounds=False)
        self.start()
        self.finish_round()
        tick_tournaments()
        tournament = Tournament.objects.get(pk=self.pk)
        self.assertEqual(tournament.current_round, 1)
        self.assertIsNone(tournament.next_round_at)
        self.start(expected_round=1)
        self.assertEqual(Tournament.objects.get(pk=self.pk).current_round, 2)

    def test_stale_advance_does_not_generate_an_extra_round(self):
        self.start(expected_round=0)
        self.finish_round()
        response = self.start(expected_round=0)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["current_round"], 1)
        self.assertEqual(Game.objects.filter(tournament_id=self.pk).count(), 2)

    def test_organizer_can_spectate_without_taking_a_seat(self):
        response = self.client.post(
            "/api/tournaments/",
            {"title": "Spectator Host", "participate": False},
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["participants"], 0)
        self.assertFalse(response.json()["joined"])
        self.assertEqual(self.client.delete(self.url).status_code, 200)
        self.assertFalse(TournamentEntry.objects.filter(tournament_id=self.pk, user=self.owner).exists())

    def test_schedule_starts_when_due_and_not_before(self):
        at = timezone.now() + timedelta(minutes=3)
        Tournament.objects.filter(pk=self.pk).update(starts_at=at)
        tick_tournaments()
        self.assertEqual(Tournament.objects.get(pk=self.pk).current_round, 0)
        with patch("django.utils.timezone.now", return_value=at + timedelta(seconds=1)):
            tick_tournaments()
        self.assertEqual(Tournament.objects.get(pk=self.pk).current_round, 1)

    def test_scheduled_empty_event_waits_for_two_players(self):
        TournamentEntry.objects.filter(tournament_id=self.pk).exclude(user=self.owner).delete()
        Tournament.objects.filter(pk=self.pk).update(starts_at=timezone.now() - timedelta(seconds=1))
        tick_tournaments()
        self.assertEqual(Tournament.objects.get(pk=self.pk).status, "registration")
        self.client.force_login(self.users[1])
        response = self.client.post(self.url)
        self.assertEqual(response.json()["status"], "active")

    def test_withdraw_resigns_current_game_and_can_rejoin_for_the_next_round(self):
        self.start()
        game = Game.objects.get(tournament_id=self.pk, white=self.owner)
        response = self.client.delete(self.url)
        self.assertFalse(response.json()["joined"])
        game.refresh_from_db()
        self.assertEqual((game.status, game.result, game.termination), ("finished", "0-1", "withdrawal"))
        response = self.client.post(self.url)
        self.assertTrue(response.json()["joined"])
        self.finish_round()
        self.start(expected_round=1)
        self.assertTrue(
            Game.objects.filter(tournament_id=self.pk, round=2, white=self.owner).exists()
            or Game.objects.filter(tournament_id=self.pk, round=2, black=self.owner).exists()
        )

    def test_late_join_before_halfway_starts_with_no_free_points(self):
        self.start()
        self.client.force_login(self.users[4])
        response = self.client.post(self.url)
        self.assertTrue(response.json()["joined"])
        row = next(row for row in response.json()["standings"] if row["user_id"] == self.users[4].pk)
        self.assertEqual(row["points"], 0)
        self.assertEqual(row["round_results"], [None])
        self.client.force_login(self.owner)
        self.finish_round()
        self.start()
        self.client.force_login(self.users[5])
        self.assertEqual(self.client.post(self.url).status_code, 400)

    def test_capacity_settings_validation_and_owner_permissions(self):
        self.assertEqual(
            self.client.patch(self.url, {"max_players": 3}, content_type="application/json").status_code, 400
        )
        self.assertEqual(
            self.client.patch(self.url, {"max_players": 4}, content_type="application/json").status_code, 200
        )
        self.client.force_login(self.users[4])
        self.assertEqual(self.client.post(self.url).status_code, 400)
        self.assertEqual(
            self.client.patch(self.url, {"title": "Not mine"}, content_type="application/json").status_code,
            403,
        )
        self.assertEqual(self.client.post(self.url + "cancel/").status_code, 403)
        self.client.force_login(self.owner)
        self.start()
        self.assertEqual(
            self.client.patch(self.url, {"title": "Too late"}, content_type="application/json").status_code,
            400,
        )

    def test_invalid_schedule_and_flags_are_rejected(self):
        for data in (
            {"starts_at": "bad"},
            {"starts_at": "2026-01-01T10:00:00Z"},
            {"auto_rounds": "false"},
            {"rounds": 99},
        ):
            with self.subTest(data=data):
                self.assertEqual(
                    self.client.patch(self.url, data, content_type="application/json").status_code, 400
                )

    def test_owner_cancellation_preserves_finished_results_and_closes_active_games(self):
        self.start()
        first, second = list(Game.objects.filter(tournament_id=self.pk).order_by("pk"))
        game_action(first.black, first.pk, "resign")
        response = self.client.post(self.url + "cancel/")
        self.assertEqual(response.json()["status"], "cancelled")
        self.assertEqual(response.json()["winner_ids"], [])
        first.refresh_from_db()
        second.refresh_from_db()
        self.assertEqual(first.result, "1-0")
        self.assertEqual(
            (second.status, second.result, second.termination), ("finished", "*", "tournament_cancelled")
        )
        self.assertEqual(self.client.post(self.url).status_code, 400)

    def test_opening_grace_and_no_show_withdrawal(self):
        self.start()
        game = Game.objects.get(tournament_id=self.pk, white=self.owner)
        self.assertEqual(
            self.client.post(
                f"/api/games/{game.pk}/move/",
                {"move": "e2e4", "revision": 0},
                content_type="application/json",
            ).status_code,
            400,
        )
        game.last_move_at = timezone.now() - timedelta(seconds=61)
        game.save(update_fields=["last_move_at"])
        expire_clock(game)
        self.assertEqual(game.termination, "no_show")
        self.client.get(self.url)
        self.assertTrue(TournamentEntry.objects.get(tournament_id=self.pk, user=self.owner).withdrawn)
        self.client.post(self.url)
        self.client.get(self.url)
        self.assertFalse(TournamentEntry.objects.get(tournament_id=self.pk, user=self.owner).withdrawn)

    def test_ties_share_rank_and_round_cells_retain_draws(self):
        Tournament.objects.filter(pk=self.pk).update(rounds=1)
        self.start()
        self.finish_round(draw=True)
        result = self.client.get(self.url).json()
        self.assertEqual(result["status"], "finished")
        self.assertEqual(len(result["winner_ids"]), 4)
        self.assertEqual([row["rank"] for row in result["standings"]], [1] * 4)
        self.assertTrue(all(row["round_results"][0]["points"] == 0.5 for row in result["standings"]))

    def test_byes_survive_migration_without_changing_points(self):
        tournament = Tournament.objects.get(pk=self.pk)
        TournamentEntry.objects.filter(tournament=tournament, user=self.users[3]).delete()
        tournament.current_round = 1
        tournament.save()
        Game.objects.create(tournament=tournament, round=1, white=self.users[0], black=self.users[1])
        entry = TournamentEntry.objects.get(tournament=tournament, user=self.users[2])
        entry.byes = 1
        entry.save()
        before = standings(tournament)
        migration = importlib.import_module("apps.play.migrations.0003_tournament_worker_index")
        migration.backfill_entries(apps, None)
        entry.refresh_from_db()
        self.assertEqual(entry.bye_rounds, [1])
        self.assertEqual([row["points"] for row in standings(tournament)], [row["points"] for row in before])

    def test_pgn_download_contains_the_tournament_and_round(self):
        self.start()
        response = self.client.get(self.url + "pgn/")
        self.assertEqual(response.status_code, 200)
        self.assertIn('[Event "Lifecycle Cup"]', response.content.decode())
        self.assertIn('[Round "1"]', response.content.decode())
        self.assertIn("attachment;", response["Content-Disposition"])

    def test_exhausted_pairings_finish_without_a_rematch(self):
        TournamentEntry.objects.filter(tournament_id=self.pk).exclude(user__in=self.users[:2]).delete()
        self.start()
        self.finish_round()
        result = self.start().json()
        self.assertEqual((result["status"], result["finish_reason"]), ("finished", "no_pairings"))
        self.assertEqual(len(result["games"]), 1)


class TournamentWorkerCommandTests(TransactionTestCase):
    def test_worker_once_command_runs_lifecycle(self):
        # The command closes obsolete connections, just like a standalone worker.
        # Its fixtures must be committed rather than hidden in TestCase's atomic block.
        users = [Account.objects.create_user(username=f"worker-player-{i}") for i in range(2)]
        tournament = Tournament.objects.create(
            owner=users[0], title="Scheduled worker cup", starts_at=timezone.now() - timedelta(seconds=1)
        )
        TournamentEntry.objects.bulk_create(
            [TournamentEntry(tournament=tournament, user=user) for user in users]
        )
        output = io.StringIO()
        with TemporaryDirectory() as folder:
            heartbeat = Path(folder) / "heartbeat"
            call_command("run_tournaments", once=True, heartbeat=str(heartbeat), stdout=output)
            self.assertTrue(heartbeat.exists())
        tournament.refresh_from_db()
        self.assertEqual((tournament.status, tournament.current_round), ("active", 1))
        self.assertEqual(tournament.games.count(), 1)
        self.assertIn("Checked 1 tournaments.", output.getvalue())
