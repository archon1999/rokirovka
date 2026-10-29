import uuid

from django.conf import settings
from django.db import models


class Puzzle(models.Model):
    key = models.CharField(max_length=50, unique=True)
    fen = models.CharField(max_length=120)
    moves = models.JSONField()
    rating = models.PositiveIntegerField(default=1000)
    themes = models.JSONField(default=list)
    explanation = models.TextField(blank=True)
    source = models.CharField(max_length=30, default="original")
    source_url = models.URLField(max_length=500, blank=True)
    popularity = models.SmallIntegerField(default=100)

    class Meta:
        indexes = [models.Index(fields=["rating"])]


class TrainingRun(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    mode = models.CharField(max_length=20)
    theme = models.CharField(max_length=60, blank=True)
    puzzle_ids = models.JSONField(default=list)
    index = models.PositiveIntegerField(default=0)
    line_index = models.PositiveIntegerField(default=0)
    fen = models.CharField(max_length=120, blank=True)
    score = models.PositiveIntegerField(default=0)
    mistakes = models.PositiveIntegerField(default=0)
    combo = models.PositiveIntegerField(default=0)
    puzzle_done = models.BooleanField(default=False)
    finished = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    room = models.ForeignKey(
        "RaceRoom", null=True, blank=True, on_delete=models.SET_NULL, related_name="runs"
    )


class PuzzleAttempt(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    puzzle = models.ForeignKey(Puzzle, on_delete=models.CASCADE)
    run = models.ForeignKey(TrainingRun, on_delete=models.CASCADE)
    solved = models.BooleanField()
    rated = models.BooleanField(default=False)
    rating_change = models.SmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["run", "puzzle"], name="unique_run_attempt")]


class RaceRoom(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    puzzle_ids = models.JSONField(default=list)
    starts_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class DrillAttempt(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    kind = models.CharField(max_length=30)
    challenge_id = models.UUIDField(default=uuid.uuid4, unique=True)
    challenge = models.JSONField(default=dict)
    answers = models.JSONField(default=list)
    score = models.PositiveIntegerField(default=0)
    finished = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class StudyLesson(models.Model):
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=180)
    summary = models.TextField()
    kind = models.CharField(max_length=20, choices=[("master", "Partiya"), ("endgame", "Endshpil")])
    game = models.OneToOneField(
        "archive.MasterGame", null=True, blank=True, on_delete=models.SET_NULL, related_name="study_lesson"
    )
    checkpoints = models.JSONField(default=list)
    topics = models.JSONField(default=list)
    source_url = models.URLField(max_length=700, blank=True)
    order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "pk"]


class StudySession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    lesson = models.ForeignKey(StudyLesson, null=True, blank=True, on_delete=models.SET_NULL)
    source_game = models.ForeignKey("play.Game", null=True, blank=True, on_delete=models.CASCADE)
    title = models.CharField(max_length=180)
    checkpoints = models.JSONField(default=list)
    answers = models.JSONField(default=list)
    index = models.PositiveSmallIntegerField(default=0)
    finished = models.BooleanField(default=False)
    review_due = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class GameReview(models.Model):
    game = models.ForeignKey("play.Game", on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    signature = models.CharField(max_length=64)
    items = models.JSONField(default=list)
    analysed_positions = models.PositiveSmallIntegerField(default=0)
    total_positions = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["game", "user"], name="unique_personal_game_review")]
