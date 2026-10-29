from django.contrib import admin

from .models import (
    DrillAttempt,
    GameReview,
    Puzzle,
    PuzzleAttempt,
    RaceRoom,
    StudyLesson,
    StudySession,
    TrainingRun,
)


@admin.register(Puzzle)
class PuzzleAdmin(admin.ModelAdmin):
    list_display = ["key", "rating", "source", "popularity"]
    search_fields = ["key", "source_url"]
    list_filter = ["source"]


admin.site.register([TrainingRun, PuzzleAttempt, RaceRoom, DrillAttempt])


@admin.register(StudyLesson)
class StudyLessonAdmin(admin.ModelAdmin):
    list_display = ["title", "kind", "is_published", "order"]
    list_filter = ["kind", "is_published"]
    search_fields = ["title", "slug"]
    prepopulated_fields = {"slug": ["title"]}


@admin.register(StudySession)
class StudySessionAdmin(admin.ModelAdmin):
    list_display = ["title", "user", "index", "finished", "updated_at"]
    list_filter = ["finished"]
    search_fields = ["title", "user__username"]
    readonly_fields = [field.name for field in StudySession._meta.fields]

    def has_add_permission(self, request):
        return False


@admin.register(GameReview)
class GameReviewAdmin(admin.ModelAdmin):
    list_display = ["game", "user", "analysed_positions", "total_positions", "created_at"]
    readonly_fields = [field.name for field in GameReview._meta.fields]

    def has_add_permission(self, request):
        return False
