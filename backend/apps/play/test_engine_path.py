import os
from concurrent.futures import CancelledError
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import BoundedSemaphore
from types import SimpleNamespace
from unittest.mock import Mock, patch

import chess.engine
from django.test import SimpleTestCase, override_settings

from .engine import EngineUnavailable, engine, engine_path


class EnginePathPermissionTests(SimpleTestCase):
    def test_terminated_engine_releases_capacity_for_the_next_batch(self):
        with (
            patch("apps.play.engine._slots", BoundedSemaphore(1)),
            patch("apps.play.engine.engine_path", return_value="stockfish"),
            patch("apps.play.engine.chess.engine.SimpleEngine.popen_uci") as open_engine,
        ):
            process = open_engine.return_value.__enter__.return_value
            process.quit.side_effect = [chess.engine.EngineTerminatedError("process exited"), None]
            with self.assertRaises(EngineUnavailable), engine():
                raise CancelledError()
            with engine() as recovered:
                self.assertIs(recovered, process)
            self.assertEqual(open_engine.return_value.__exit__.call_count, 2)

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
