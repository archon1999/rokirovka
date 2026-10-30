import os
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.test import SimpleTestCase, override_settings

from .engine import EngineUnavailable, engine_path


class EnginePathPermissionTests(SimpleTestCase):
    def test_existing_executable_needs_no_chmod_in_read_only_non_root_container(self):
        with TemporaryDirectory() as directory:
            binary = Path(directory) / "stockfish"
            binary.write_bytes(b"test executable")
            posix = SimpleNamespace(name="posix", access=Mock(return_value=True), X_OK=os.X_OK)
            with (
                override_settings(ENGINE_PATH=str(binary)),
                patch("apps.play.engine.os", posix),
                patch.object(type(binary), "chmod", side_effect=PermissionError) as chmod,
            ):
                self.assertEqual(engine_path(), str(binary))
                chmod.assert_not_called()

    def test_unowned_non_executable_reports_engine_unavailable(self):
        with TemporaryDirectory() as directory:
            binary = Path(directory) / "stockfish"
            binary.write_bytes(b"test executable")
            posix = SimpleNamespace(name="posix", access=Mock(return_value=False), X_OK=os.X_OK)
            with (
                override_settings(ENGINE_PATH=str(binary)),
                patch("apps.play.engine.os", posix),
                patch.object(type(binary), "chmod", side_effect=PermissionError),
                self.assertRaises(EngineUnavailable),
            ):
                engine_path()
