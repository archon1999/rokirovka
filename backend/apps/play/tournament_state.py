from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from .fair_play_bans import active_bans, lock_live_accounts
from .models import Game, Tournament, TournamentEntry
from .services import expire_clock
from .tournament_pairing import pair_round

ROUND_READY_SECONDS = 5


def standings(tournament, entries=None, games=None):
    entries = list(entries if entries is not None else tournament.entries.select_related("user"))
    games = list(games if games is not None else tournament.games.all())
    scores = {entry.user_id: Decimal(entry.byes) for entry in entries}
    wins = {entry.user_id: 0 for entry in entries}
    opponents = {entry.user_id: [] for entry in entries}
    cells = {entry.user_id: {} for entry in entries}
    for game in games:
        for user_id, other_id, color in (
            (game.white_id, game.black_id, "white"),
            (game.black_id, game.white_id, "black"),
        ):
            if user_id not in scores:
                continue
            points = None
            if game.status == "finished" and game.result in ("1-0", "0-1", "1/2-1/2"):
                points = (
                    Decimal(".5")
                    if game.result == "1/2-1/2"
                    else Decimal(int(game.result == ("1-0" if color == "white" else "0-1")))
                )
                scores[user_id] += points
                wins[user_id] += int(points == 1)
            opponents[user_id].append(other_id)
            cells[user_id][game.round] = {
                "round": game.round,
                "game_id": str(game.pk),
                "opponent_id": other_id,
                "color": color,
                "points": float(points) if points is not None else None,
                "status": game.status,
                "bye": False,
            }
    rows = []
    for entry in entries:
        for round_number in entry.bye_rounds:
            cells[entry.user_id][round_number] = {
                "round": round_number,
                "game_id": None,
                "opponent_id": None,
                "color": None,
                "points": 1,
                "status": "finished",
                "bye": True,
            }
        rows.append(
            {
                "user_id": entry.user_id,
                "name": entry.user.display_name,
                "rating": entry.rating,
                "points": float(scores[entry.user_id]),
                "buchholz": float(
                    sum((scores.get(other, 0) for other in opponents[entry.user_id]), Decimal(0))
                ),
                "wins": wins[entry.user_id],
                "byes": entry.byes,
                "withdrawn": entry.withdrawn,
                "joined_round": entry.joined_round,
                "round_results": [
                    cells[entry.user_id].get(round_number)
                    for round_number in range(1, tournament.current_round + 1)
                ],
            }
        )
    rows.sort(
        key=lambda row: (-row["points"], -row["buchholz"], -row["wins"], -row["rating"], row["user_id"])
    )
    previous, place = None, 0
    for index, row in enumerate(rows, 1):
        key = (row["points"], row["buchholz"], row["wins"])
        if key != previous:
            place = index
        row["rank"], previous = place, key
    return rows


def complete(tournament, reason="rounds_completed"):
    points = {row["user_id"]: row["points"] for row in standings(tournament)}
    entries = list(tournament.entries.all())
    for entry in entries:
        entry.points = points[entry.user_id]
    TournamentEntry.objects.bulk_update(entries, ["points"])
    tournament.status = "finished"
    tournament.finished_at = timezone.now()
    tournament.finish_reason = reason
    tournament.next_round_at = None
    tournament.revision += 1
    tournament.save()


def withdraw_banned_entries(tournament):
    entries = tournament.entries.filter(withdrawn=False, user_id__in=active_bans().values("user_id"))
    if tournament.status == "registration":
        changed, _ = entries.delete()
    else:
        changed = entries.update(withdrawn=True)
    if changed:
        tournament.revision += 1
        tournament.save(update_fields=["revision"])


def settle_banned_entries():
    ids = (
        TournamentEntry.objects.filter(
            withdrawn=False,
            user_id__in=active_bans().values("user_id"),
            tournament__status__in=("registration", "active"),
        )
        .values_list("tournament_id", flat=True)
        .distinct()
    )
    for pk in list(ids):
        with transaction.atomic():
            tournament = (
                Tournament.objects.select_for_update()
                .filter(pk=pk, status__in=("registration", "active"))
                .first()
            )
            if tournament:
                withdraw_banned_entries(tournament)


def start_round(tournament):
    """Caller holds the tournament row lock, including when called by the worker."""
    lock_live_accounts(tournament.entries.filter(withdrawn=False).values("user_id"))
    withdraw_banned_entries(tournament)
    entries = list(tournament.entries.select_related("user"))
    active = [entry for entry in entries if not entry.withdrawn]
    if len(active) < 2:
        if tournament.current_round:
            complete(tournament, "not_enough_players")
        return False
    if tournament.current_round >= tournament.rounds:
        complete(tournament)
        return False
    games = list(tournament.games.all())
    ranking = standings(tournament, entries, games)
    result = pair_round(active, ranking, games, tournament.current_round + 1)
    if result is None:
        complete(tournament, "no_pairings")
        return False
    pairs, byes = result
    tournament.current_round += 1
    tournament.status = "active"
    tournament.next_round_at = None
    tournament.revision += 1
    tournament.save()
    scores = {row["user_id"]: row["points"] for row in ranking}
    for entry in entries:
        entry.points = scores[entry.user_id]
        if entry.user_id in byes:
            entry.byes += 1
            entry.points += 1
            entry.bye_rounds = [*entry.bye_rounds, tournament.current_round]
    TournamentEntry.objects.bulk_update(entries, ["points", "byes", "bye_rounds"])
    ready_at = timezone.now() + timedelta(seconds=ROUND_READY_SECONDS)
    Game.objects.bulk_create(
        [
            Game(
                white_id=white,
                black_id=black,
                mode="tournament",
                status="active",
                tournament=tournament,
                round=tournament.current_round,
                white_ms=tournament.initial_ms,
                black_ms=tournament.initial_ms,
                initial_ms=tournament.initial_ms,
                increment_ms=tournament.increment_ms,
                last_move_at=ready_at,
            )
            for white, black in pairs
        ]
    )
    return True


def synchronize(tournament):
    if tournament.status not in ("registration", "active"):
        return
    now = timezone.now()
    if tournament.status == "registration":
        if tournament.starts_at and tournament.starts_at <= now:
            start_round(tournament)
        return
    for game in tournament.games.select_for_update().filter(status="active").order_by("pk"):
        expire_clock(game)
    for game in tournament.games.filter(round=tournament.current_round, termination="no_show"):
        loser = game.white_id if game.result == "0-1" else game.black_id
        changed = tournament.entries.filter(
            user_id=loser, withdrawn=False, joined_round__lte=game.round
        ).update(withdrawn=True)
        if changed:
            tournament.revision += 1
            tournament.save(update_fields=["revision"])
    if tournament.games.filter(status="active").exists():
        return
    if tournament.current_round >= tournament.rounds:
        complete(tournament)
    elif tournament.entries.filter(withdrawn=False).count() < 2:
        complete(tournament, "not_enough_players")
    elif tournament.auto_rounds:
        if not tournament.next_round_at:
            ended = tournament.games.filter(round=tournament.current_round).order_by("-ended_at").first()
            tournament.next_round_at = (ended.ended_at if ended and ended.ended_at else now) + timedelta(
                seconds=tournament.round_interval
            )
            tournament.revision += 1
            tournament.save(update_fields=["next_round_at", "revision"])
        if tournament.next_round_at <= now:
            start_round(tournament)


def tick_tournaments():
    ids = Tournament.objects.filter(
        Q(status="active") | Q(status="registration", starts_at__lte=timezone.now())
    ).values_list("pk", flat=True)
    count = 0
    for pk in list(ids):
        with transaction.atomic():
            tournament = Tournament.objects.select_for_update(skip_locked=True).filter(pk=pk).first()
            if tournament:
                synchronize(tournament)
                count += 1
    return count
