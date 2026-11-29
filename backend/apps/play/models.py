import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


class Game(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    white = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="white_games"
    )
    black = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="black_games"
    )
    mode = models.CharField(max_length=20, default="computer")
    status = models.CharField(max_length=20, default="active")
    fen = models.CharField(max_length=120, default=START_FEN)
    start_fen = models.CharField(max_length=120, default=START_FEN)
    moves = models.JSONField(default=list)
    premove = models.CharField(max_length=5, null=True, editable=False)
    result = models.CharField(max_length=10, default="*")
    termination = models.CharField(max_length=40, blank=True)
    ai_level = models.PositiveSmallIntegerField(default=3)
    white_ms = models.PositiveIntegerField(default=600000)
    black_ms = models.PositiveIntegerField(default=600000)
    initial_ms = models.PositiveIntegerField(default=600000)
    increment_ms = models.PositiveIntegerField(default=5000)
    last_move_at = models.DateTimeField(null=True, blank=True)
    draw_offer_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="draw_offers"
    )
    revision = models.PositiveIntegerField(default=0)
    rated = models.BooleanField(default=False)
    ratings_applied = models.BooleanField(default=False)
    tournament = models.ForeignKey(
        "Tournament", null=True, blank=True, on_delete=models.SET_NULL, related_name="games"
    )
    round = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)


class FairPlaySample(models.Model):
    game = models.ForeignKey(Game, on_delete=models.CASCADE)
    ply = models.PositiveSmallIntegerField()
    white = models.BooleanField()
    fen = models.CharField(max_length=120)
    move = models.CharField(max_length=5)
    outcome = models.CharField(max_length=8, default="pending")
    think_ms = models.PositiveIntegerField(null=True)
    verification = models.CharField(max_length=8, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["game", "ply"], name="fairplay_game_ply")]
        indexes = [models.Index(fields=["outcome", "id"]), models.Index(fields=["created_at"])]


class FairPlayReview(models.Model):
    game = models.ForeignKey(Game, on_delete=models.CASCADE)
    white = models.BooleanField()
    reviewer = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    reviewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["game", "white"], name="fairplay_game_side_review")]


class FairPlayBan(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="fair_play_bans"
    )
    issued_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField()
    evidence = models.JSONField()
    lifted_at = models.DateTimeField(null=True)
    lifted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )

    class Meta:
        indexes = [models.Index(fields=["user", "-issued_at"]), models.Index(fields=["expires_at"])]


class MatchTicket(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    initial_ms = models.PositiveIntegerField()
    increment_ms = models.PositiveIntegerField()
    game = models.ForeignKey(Game, null=True, blank=True, on_delete=models.SET_NULL)
    updated_at = models.DateTimeField(auto_now=True)


class Tournament(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    title = models.CharField(max_length=120)
    status = models.CharField(max_length=20, default="registration")
    rounds = models.PositiveSmallIntegerField(default=3)
    current_round = models.PositiveSmallIntegerField(default=0)
    initial_ms = models.PositiveIntegerField(default=300000)
    increment_ms = models.PositiveIntegerField(default=3000)
    description = models.TextField(blank=True)
    max_players = models.PositiveSmallIntegerField(default=32)
    auto_rounds = models.BooleanField(default=False)
    round_interval = models.PositiveSmallIntegerField(default=15)
    starts_at = models.DateTimeField(null=True, blank=True)
    next_round_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    finish_reason = models.CharField(max_length=40, blank=True)
    revision = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["status", "starts_at"])]


class TournamentEntry(models.Model):
    tournament = models.ForeignKey(Tournament, on_delete=models.CASCADE, related_name="entries")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    points = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    byes = models.PositiveSmallIntegerField(default=0)
    bye_rounds = models.JSONField(default=list)
    withdrawn = models.BooleanField(default=False)
    rating = models.PositiveIntegerField(default=1200)
    joined_round = models.PositiveSmallIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["tournament", "user"], name="unique_tournament_entry")]
