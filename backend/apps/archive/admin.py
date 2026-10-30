from django.contrib import admin

from .models import Event, MasterGame, Player, RatingSnapshot, Result, Season


@admin.register(Player)
class PlayerAdmin(admin.ModelAdmin):
    list_display = ["name", "title", "fide_id", "is_listed"]
    list_filter = ["is_listed"]
    search_fields = ["name", "fide_id"]


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ["title", "season", "start_date", "verification"]
    list_filter = ["season", "verification"]
    search_fields = ["title", "location"]


admin.site.register([RatingSnapshot, Season, Result, MasterGame])
