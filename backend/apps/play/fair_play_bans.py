from collections import Counter
from datetime import timedelta
from statistics import median

from django.db import transaction
from django.db.models import Case, Count, F, Q, When
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from apps.accounts.models import Account

from .engine import engine
from .fair_play import REVIEW_WINDOW, classify_sample
from .models import FairPlayBan, FairPlayReview, FairPlaySample, Game

BAN_DURATION = timedelta(days=7)
COMPETITIVE_MODES = ("rated", "tournament")
MIN_POSITIONS = 36
MIN_PER_OPPONENT = 8
MIN_OPPONENTS = 3
VERIFICATION_BATCH = 8


def active_bans():
    return FairPlayBan.objects.filter(lifted_at__isnull=True, expires_at__gt=timezone.now())


def lock_live_accounts(ids):
    # Admission and adjudication serialize on the same seats. A no-key lock
    # allows unrelated foreign-key inserts, including the move sample itself.
    return list(
        Account.objects.select_for_update(no_key=True)
        .filter(pk__in=ids)
        .order_by("pk")
        .values_list("pk", flat=True)
    )


def require_live_play(user):
    expiry = active_bans().filter(user_id=user.pk).values_list("expires_at", flat=True).first()
    if expiry:
        until = timezone.localtime(expiry).strftime("%d.%m.%Y %H:%M")
        raise PermissionDenied(
            f"Halol o‘yin tekshiruvi sababli jonli o‘yin {until} gacha cheklangan (Toshkent vaqti)."
        )


def candidate_ids():
    return (
        FairPlaySample.objects.filter(
            game__mode__in=COMPETITIVE_MODES,
            created_at__gte=timezone.now() - REVIEW_WINDOW,
            think_ms__isnull=False,
            outcome="match",
        )
        .annotate(player=Case(When(white=True, then=F("game__white_id")), default=F("game__black_id")))
        .exclude(player__isnull=True)
        .exclude(player__in=active_bans().values("user_id"))
        .values("player")
        .annotate(matches=Count("pk"), games=Count("game_id", distinct=True))
        .filter(matches__gte=MIN_POSITIONS * 9 // 10, games__gte=MIN_OPPONENTS)
        .values_list("player", flat=True)
    )


def evidence_samples(user_id):
    now = timezone.now()
    since = now - REVIEW_WINDOW
    last = FairPlayBan.objects.filter(user_id=user_id).order_by("-issued_at").first()
    if last:
        since = max(since, last.lifted_at or last.expires_at)
    if since >= now:
        return []
    games = list(
        Game.objects.filter(
            Q(white_id=user_id, black__is_guest=False) | Q(black_id=user_id, white__is_guest=False),
            mode__in=COMPETITIVE_MODES,
            initial_ms__gte=180000,
            created_at__gte=since,
        )
        .exclude(white_id=F("black_id"))
        .order_by("-created_at", "-pk")
        .values("pk", "white_id", "black_id")[:5]
    )
    sides = {g["pk"]: g["white_id"] == user_id for g in games}
    opponents = {g["pk"]: g["black_id"] if sides[g["pk"]] else g["white_id"] for g in games}
    for game_id, side in FairPlayReview.objects.filter(game_id__in=sides).values_list("game_id", "white"):
        if sides[game_id] == side:
            opponents.pop(game_id, None)
    if len(set(opponents.values())) < MIN_OPPONENTS:
        return []
    samples = FairPlaySample.objects.filter(
        Q(white=True, game_id__in=[pk for pk in opponents if sides[pk]])
        | Q(white=False, game_id__in=[pk for pk in opponents if not sides[pk]]),
        think_ms__isnull=False,
    ).order_by("id")
    positions = set()
    rows = []
    for sample in samples:
        if sample.outcome == "pending":
            return []
        if sample.outcome not in ("match", "other"):
            continue
        # Ignore move counters when comparing transpositions across games.
        position = sample.fen.rsplit(" ", 2)[0]
        if position not in positions:
            positions.add(position)
            rows.append((sample, opponents[sample.game_id]))
    return rows


def assess(rows, *, verified):
    if verified and any(s.verification is None for s, _ in rows):
        return None
    judged = [(s, opp) for s, opp in rows if not verified or s.verification in ("match", "other")]
    checked = len(judged)
    if checked < MIN_POSITIONS:
        return None
    matched = sum((s.verification if verified else s.outcome) == "match" for s, _ in judged)
    if matched * 100 < checked * (98 if verified else 90):
        return None
    middle = median(s.think_ms for s, _ in judged)
    if not 2000 <= middle <= 20000:
        return None
    regular = [(s, opp) for s, opp in judged if abs(s.think_ms - middle) <= 400]
    if len(regular) * 100 < checked * 80:
        return None
    # One long game (or repeated games with one opponent) cannot supply the signal.
    per_game = Counter((s.game_id, opp) for s, opp in regular)
    opponents = {opp for (_, opp), count in per_game.items() if count >= MIN_PER_OPPONENT}
    if len(opponents) < MIN_OPPONENTS:
        return None
    games = {}
    for sample, _ in judged:
        row = games.setdefault(
            str(sample.game_id),
            {"game": str(sample.game_id), "ply": sample.ply, "checked": 0, "matched": 0, "positions": []},
        )
        row["checked"] += 1
        row["matched"] += int((sample.verification if verified else sample.outcome) == "match")
        if verified:
            row["positions"].append(
                {
                    "ply": sample.ply,
                    "move": sample.move,
                    "think_ms": sample.think_ms,
                    "first_pass": sample.outcome,
                    "second_pass": sample.verification,
                }
            )
    return {
        "policy": 1,
        "checked": checked,
        "matched": matched,
        "opponents": len(opponents),
        "median_ms": int(middle),
        "regular": len(regular),
        "games": list(games.values()),
    }


@transaction.atomic
def issue_if_confirmed(user_id):
    lock_live_accounts([user_id])
    rows = evidence_samples(user_id)
    evidence = assess(rows, verified=True) if assess(rows, verified=False) else None
    if not evidence:
        return None
    now = timezone.now()
    return FairPlayBan.objects.create(
        user_id=user_id, issued_at=now, expires_at=now + BAN_DURATION, evidence=evidence
    )


def check_auto_bans(heartbeat, engine_factory=engine):
    """Only promising multi-game patterns use a second, more expensive engine pass."""
    pending = False
    for user_id in candidate_ids():
        rows = evidence_samples(user_id)
        if not assess(rows, verified=False):
            continue
        unverified = [s for s, _ in rows if s.verification is None]
        if unverified:
            with engine_factory() as process:
                for sample in unverified[:VERIFICATION_BATCH]:
                    outcome = classify_sample(sample, process, nodes=180000)
                    FairPlaySample.objects.filter(pk=sample.pk, verification__isnull=True).update(
                        verification=outcome
                    )
                    heartbeat()
            if len(unverified) > VERIFICATION_BATCH:
                pending = True
                continue
        if unverified or assess(rows, verified=True):
            issue_if_confirmed(user_id)
    return pending
