import os
import threading
from concurrent.futures import CancelledError
from contextlib import contextmanager, suppress
from pathlib import Path

import chess.engine
from django.conf import settings
from rest_framework.exceptions import APIException

_slots = threading.BoundedSemaphore(2)
_ENGINE_ERRORS = (chess.engine.EngineError, CancelledError, TimeoutError, OSError)


class EngineUnavailable(APIException):
    status_code = 503
    default_detail = "Tahlil dvigateli hozir band. Bir ozdan keyin qayta urinib ko‘ring."


def engine_path():
    if settings.ENGINE_PATH:
        path = Path(settings.ENGINE_PATH)
    else:
        root = settings.BASE_DIR / "engines"
        binaries = (
            list(root.rglob("*.exe"))
            if os.name == "nt"
            else [
                p
                for p in root.rglob("*")
                if p.is_file() and p.name.startswith("stockfish") and "." not in p.name
            ]
        )
        if not binaries:
            raise EngineUnavailable(
                "Stockfish o‘rnatilmagan. Serverda manage.py install_engine buyrug‘ini bajaring."
            )
        path = binaries[0]
    if not path.is_file():
        raise EngineUnavailable("Stockfish manzili topilmadi.")
    if os.name != "nt" and not os.access(path, os.X_OK):
        try:
            path.chmod(path.stat().st_mode | 0o111)
        except OSError as exc:
            raise EngineUnavailable("Stockfish faylini ishga tushirishga ruxsat yo‘q.") from exc
    return str(path)


@contextmanager
def engine():
    if not _slots.acquire(timeout=3):
        raise EngineUnavailable()
    try:
        with chess.engine.SimpleEngine.popen_uci(engine_path(), timeout=8) as process:
            try:
                process.configure({"Threads": 1, "Hash": 32})
                yield process
            finally:
                # A killed subprocess has already closed its protocol. The outer
                # context still closes the transport and releases our local slot.
                with suppress(*_ENGINE_ERRORS):
                    process.quit()
    except _ENGINE_ERRORS as exc:
        raise EngineUnavailable() from exc
    finally:
        _slots.release()


def computer_move(board, level):
    with engine() as process:
        process.configure({"Skill Level": (level - 1) * 4})
        return process.play(board, chess.engine.Limit(time=0.08 + level * 0.08)).move


def evaluate(board):
    if board.is_game_over():
        return []
    with engine() as process:
        results = process.analyse(board, chess.engine.Limit(time=0.45), multipv=3)
    lines = []
    for result in results:
        score = result["score"].white()
        trial, san = board.copy(), []
        for move in result.get("pv", [])[:10]:
            san.append(trial.san(move))
            trial.push(move)
        lines.append(
            {
                "cp": score.score(),
                "mate": score.mate(),
                "moves": [m.uci() for m in result.get("pv", [])[:10]],
                "san": san,
                "depth": result.get("depth", 0),
            }
        )
    return lines
