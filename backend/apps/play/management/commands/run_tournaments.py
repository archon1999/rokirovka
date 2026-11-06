import signal
import tempfile
import threading
import time
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import close_old_connections

from apps.play.tournament_state import tick_tournaments


class Command(BaseCommand):
    help = "Advance scheduled tournaments, expire clocks and start automatic rounds."

    def add_arguments(self, parser):
        parser.add_argument("--once", action="store_true")
        parser.add_argument("--interval", type=float, default=2)
        parser.add_argument(
            "--heartbeat", default=str(Path(tempfile.gettempdir()) / "rokirovka-tournaments.heartbeat")
        )

    def handle(self, *args, **options):
        if not 0.25 <= options["interval"] <= 10:
            raise CommandError("Interval must be between 0.25 and 10 seconds.")
        stopping = threading.Event()
        if not options["once"]:
            signal.signal(signal.SIGTERM, lambda *_: stopping.set())
            signal.signal(signal.SIGINT, lambda *_: stopping.set())
        heartbeat = Path(options["heartbeat"])
        while not stopping.is_set():
            close_old_connections()
            try:
                count = tick_tournaments()
                heartbeat.write_text(str(time.time()), encoding="ascii")
                if options["once"]:
                    self.stdout.write(f"Checked {count} tournaments.")
            except Exception as error:
                if options["once"]:
                    raise
                self.stderr.write(f"Tournament worker: {type(error).__name__}: {error}")
            finally:
                close_old_connections()
            if options["once"]:
                break
            stopping.wait(options["interval"])
