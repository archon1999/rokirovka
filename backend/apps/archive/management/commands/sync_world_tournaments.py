from datetime import timedelta

import requests
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.archive.broadcasts import BROADCAST_ID, broadcast_session, fetch_broadcast, fetch_broadcasts, fetch_standings, parse_broadcast
from apps.archive.models import TournamentBroadcast


class Command(BaseCommand):
    help = "Sync official Lichess broadcasts and their published player standings."

    def add_arguments(self, parser):
        parser.add_argument("--include", action="append", default=[], metavar="BROADCAST_ID")

    def handle(self, *args, **options):
        include = list(dict.fromkeys(options["include"]))
        if any(not BROADCAST_ID.fullmatch(value) for value in include):
            raise CommandError("Broadcast IDs must be eight letters or digits.")
        checked = timezone.now()
        today = timezone.localdate(checked)
        with broadcast_session() as session:
            try:
                records = fetch_broadcasts(session, include)
            except (requests.RequestException, ValueError, KeyError, TypeError, AttributeError) as exc:
                raise CommandError(f"Broadcast catalog was not updated: {exc}") from exc
            # Recover final rounds for recently ended events that fell off the listing.
            missing = TournamentBroadcast.objects.filter(
                end_date__range=(today - timedelta(days=14), today),
            ).exclude(external_id__in=records).exclude(details__complete=True).order_by("-end_date")
            rate_limited = False
            for old in missing[:8]:
                try:
                    record = parse_broadcast(fetch_broadcast(session, old.external_id))
                except (requests.RequestException, ValueError, KeyError, TypeError, AttributeError) as exc:
                    self.stderr.write(f"Broadcast skipped for {old.external_id}: {exc}")
                    if isinstance(exc, requests.HTTPError) and exc.response is not None and exc.response.status_code == 429:
                        rate_limited = True
                        break
                else:
                    if record:
                        records[record[0]] = record[1]
            existing = TournamentBroadcast.objects.in_bulk(records)
            candidates = []
            for key, fields in records.items():
                old = existing.get(key)
                if fields["start_date"] > today:
                    continue
                if key not in include and old and old.standings_checked_at and old.details.get("complete") and fields["details"]["complete"]:
                    continue
                candidates.append(key)
            # Fetch never-checked tournaments first so a large event cannot crowd out others.
            candidates.sort(key=lambda key: (
                key not in include,
                existing[key].standings_checked_at if key in existing and existing[key].standings_checked_at
                else checked - timedelta(days=365),
                -records[key]["details"].get("tier", 0),
                -records[key]["end_date"].toordinal(),
            ))
            standings = {}
            for key in ([] if rate_limited else candidates[:40]):
                try:
                    rows = fetch_standings(session, key)
                except (requests.RequestException, ValueError, KeyError, TypeError, AttributeError) as exc:
                    self.stderr.write(f"Standings skipped for {key}: {exc}")
                    if isinstance(exc, requests.HTTPError) and exc.response is not None and exc.response.status_code == 429:
                        break
                else:
                    if rows:
                        standings[key] = rows
        with transaction.atomic():
            for key, fields in records.items():
                if key in standings:
                    fields.update(standings=standings[key], standings_checked_at=checked)
                TournamentBroadcast.objects.update_or_create(external_id=key, defaults={**fields, "checked_at": checked})
        self.stdout.write(self.style.SUCCESS(f"Updated {len(records)} broadcasts and {len(standings)} standings."))
