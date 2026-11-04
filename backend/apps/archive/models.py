from django.db import models
from django.utils import timezone


class Player(models.Model):
    slug = models.SlugField(unique=True)
    fide_id = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=120)
    title = models.CharField(max_length=10)
    born = models.PositiveIntegerField()
    bio = models.TextField()
    details = models.JSONField(default=dict, blank=True)
    color = models.CharField(max_length=20, default="#b6d699")
    order = models.PositiveSmallIntegerField(default=0)
    is_listed = models.BooleanField(default=True)

    class Meta:
        ordering = ["order"]


class WorldRatingList(models.Model):
    discipline = models.CharField(
        max_length=12, choices=[("standard", "Standard"), ("rapid", "Rapid"), ("blitz", "Blitz")]
    )
    category = models.CharField(max_length=8, choices=[("open", "Open"), ("women", "Women")])
    period = models.DateField(null=True, blank=True)
    rows = models.JSONField(default=list)
    checked_at = models.DateTimeField(null=True, blank=True)
    next_refresh_at = models.DateTimeField(default=timezone.now)
    last_error = models.CharField(max_length=240, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["discipline", "category"], name="unique_world_rating_list")
        ]


class RatingSnapshot(models.Model):
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="ratings")
    period = models.DateField()
    standard = models.PositiveIntegerField(null=True, blank=True)
    rapid = models.PositiveIntegerField(null=True, blank=True)
    blitz = models.PositiveIntegerField(null=True, blank=True)
    source_url = models.URLField(max_length=700)
    checked_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["period"]
        constraints = [models.UniqueConstraint(fields=["player", "period"], name="unique_rating_snapshot")]


class Season(models.Model):
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=120)
    description = models.TextField()
    year = models.PositiveIntegerField()

    class Meta:
        ordering = ["-year"]


class Event(models.Model):
    slug = models.SlugField(unique=True)
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="events")
    title = models.CharField(max_length=200)
    kind = models.CharField(max_length=40)
    location = models.CharField(max_length=160)
    start_date = models.DateField()
    end_date = models.DateField()
    summary = models.TextField()
    source_url = models.URLField(max_length=700)
    verification = models.CharField(max_length=20, default="verified")
    checked_on = models.DateField()

    class Meta:
        ordering = ["-start_date"]


class Result(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="results")
    player = models.ForeignKey(
        Player, on_delete=models.CASCADE, null=True, blank=True, related_name="results"
    )
    team = models.CharField(max_length=120, blank=True)
    rank = models.PositiveIntegerField(null=True, blank=True)
    score = models.CharField(max_length=60, blank=True)
    award = models.CharField(max_length=120, blank=True)
    category = models.CharField(max_length=100)
    source_url = models.URLField(max_length=700)


class TournamentBroadcast(models.Model):
    external_id = models.CharField(max_length=8, primary_key=True)
    start_date = models.DateField()
    end_date = models.DateField(db_index=True)
    details = models.JSONField()
    standings = models.JSONField(default=list)
    standings_checked_at = models.DateTimeField(null=True)
    checked_at = models.DateTimeField(default=timezone.now)


class MasterGame(models.Model):
    slug = models.SlugField(unique=True)
    white = models.CharField(max_length=120)
    black = models.CharField(max_length=120)
    event = models.ForeignKey(Event, on_delete=models.SET_NULL, null=True, blank=True, related_name="games")
    date = models.DateField(null=True, blank=True)
    year = models.PositiveSmallIntegerField(null=True, blank=True)
    result = models.CharField(max_length=10)
    pgn = models.TextField()
    summary = models.TextField()
    source_url = models.URLField(max_length=700)
    details = models.JSONField(default=dict, blank=True)
    players = models.ManyToManyField(Player, blank=True, related_name="games")
