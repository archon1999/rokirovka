import io
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

import requests
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from .models import Player, RatingSnapshot


def history_response(rating):
    return Mock(
        text=f"<table><tr><td>2026-Oct</td><td>{rating}</td><td>8</td><td>2500</td><td>0</td><td>2600</td><td>0</td></tr></table>"
    )


class FideSyncTests(TestCase):
    def setUp(self):
        self.first = Player.objects.create(
            slug="first", name="First player", fide_id="100001", born=2000, order=1
        )
        self.second = Player.objects.create(
            slug="second", name="Second player", fide_id="100002", born=2000, order=2
        )

    @patch("apps.archive.management.commands.sync_fide.requests.get")
    def test_runtime_sync_is_idempotent_and_needs_no_writable_content_folder(self, fetch):
        fetch.side_effect = [history_response(2700), history_response(2600)] * 2
        with TemporaryDirectory() as directory, override_settings(BASE_DIR=Path(directory) / "backend"):
            for _ in range(2):
                call_command("sync_fide", stdout=io.StringIO())
            self.assertFalse((Path(directory) / "content").exists())
        self.assertEqual(RatingSnapshot.objects.count(), 2)
        snapshot = RatingSnapshot.objects.get(player=self.first)
        self.assertEqual(snapshot.period, date(2026, 10, 1))
        self.assertEqual((snapshot.standard, snapshot.rapid, snapshot.blitz), (2700, 2500, 2600))

    @patch("apps.archive.management.commands.sync_fide.requests.get")
    def test_unavailable_or_unrecognised_profile_preserves_all_previous_histories(self, fetch):
        for player in (self.first, self.second):
            RatingSnapshot.objects.create(player=player, period=date(2026, 10, 1), standard=2400)
        before = list(RatingSnapshot.objects.order_by("pk").values())
        for error in (requests.Timeout(), Mock(text="<html>unavailable</html>")):
            with self.subTest(error=type(error).__name__):
                fetch.side_effect = [history_response(2700), error]
                with self.assertRaises(CommandError):
                    call_command("sync_fide", stdout=io.StringIO())
                self.assertEqual(before, list(RatingSnapshot.objects.order_by("pk").values()))

    @patch("apps.archive.management.commands.sync_fide.requests.get")
    def test_manifest_export_is_explicit(self, fetch):
        fetch.side_effect = [history_response(2700), history_response(2600)]
        with TemporaryDirectory() as directory, override_settings(BASE_DIR=Path(directory) / "backend"):
            content = Path(directory) / "content"
            content.mkdir()
            call_command("sync_fide", export=True, stdout=io.StringIO())
            self.assertIn("100001", (content / "fide-import.json").read_text())
