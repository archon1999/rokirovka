from django.conf import settings
from django.core.management.base import BaseCommand

from apps.archive.profiles import seed_additional_profiles


class Command(BaseCommand):
    help = "Import the three additional sourced profiles and connect existing named results."

    def handle(self, *args, **options):
        players = seed_additional_profiles(settings.BASE_DIR.parent / "content/additional-players.json")
        self.stdout.write(self.style.SUCCESS(f"{len(players)} additional profiles imported."))
