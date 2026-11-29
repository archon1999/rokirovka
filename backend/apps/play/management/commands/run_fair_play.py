import signal
import tempfile
import threading
import time
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import close_old_connections
from django.utils import timezone

from apps.play.engine import engine
from apps.play.fair_play import REVIEW_WINDOW, score_next_sample
from apps.play.fair_play_bans import active_bans, check_auto_bans
from apps.play.models import FairPlaySample
from apps.play.services import settle_banned_players
from apps.play.tournament_state import settle_banned_entries


class Command(BaseCommand):
    help = "Check live fair-play samples outside the game clock and move transaction."

    def add_arguments(self, parser):
        parser.add_argument("--once", action="store_true", help="Process one batch and exit.")

    def handle(self, *args, **options):
        stopping = threading.Event()
        if not options["once"]:
            signal.signal(signal.SIGTERM, lambda *_: stopping.set())
            signal.signal(signal.SIGINT, lambda *_: stopping.set())
        heartbeat = Path(tempfile.gettempdir()) / "rokirovka-fair-play.heartbeat"
        next_cleanup = 0
        next_ban_check = 0
        while not stopping.is_set():
            close_old_connections()
            processed = 0
            try:
                if time.monotonic() >= next_cleanup:
                    FairPlaySample.objects.filter(created_at__lt=timezone.now() - REVIEW_WINDOW).delete()
                    next_cleanup = time.monotonic() + 86400
                if FairPlaySample.objects.filter(outcome="pending").exists():
                    with engine() as process:
                        for _ in range(12):
                            if stopping.is_set() or not score_next_sample(process):
                                break
                            processed += 1
                            heartbeat.touch()
                if time.monotonic() >= next_ban_check:
                    more = check_auto_bans(heartbeat.touch)
                    if active_bans().exists():
                        settle_banned_players()
                        settle_banned_entries()
                    next_ban_check = time.monotonic() + (2 if more else 30)
                heartbeat.touch()
            except Exception as exc:
                if options["once"]:
                    raise
                self.stderr.write(f"Fair play worker: {type(exc).__name__}: {exc}")
            finally:
                close_old_connections()
            if options["once"]:
                self.stdout.write(f"Checked {processed} positions.")
                return
            stopping.wait(0.1 if processed == 12 else 2)
