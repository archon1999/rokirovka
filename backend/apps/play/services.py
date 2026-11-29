import io
import random
from datetime import timedelta

import chess
import chess.pgn
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import Account
from common.api import integer

from .engine import computer_move
from .fair_play import LIVE_MODES, sample_move
from .fair_play_bans import active_bans, lock_live_accounts, require_live_play
from .models import Game, MatchTicket


def board_of(game):
    board = chess.Board(game.start_fen)
    for move in game.moves:
        board.push_uci(move)
    return board


def color_of(game, user):
    if not user.is_authenticated:
        return None
    if game.white_id == user.pk:
        return "white"
    if game.black_id == user.pk:
        return "black"
    return None


def finish(game, result, termination):
    if game.status == "finished":
        return
    game.status, game.result, game.termination = "finished", result, termination
    game.premove = None
    game.ended_at = timezone.now()
    game.revision += 1
    if (
        result != "*"
        and termination != "fair_play"
        and game.rated
        and not game.ratings_applied
        and game.white_id
        and game.black_id
    ):
        users = {
            u.pk: u
            for u in Account.objects.select_for_update()
            .filter(pk__in=sorted([game.white_id, game.black_id]))
            .order_by("pk")
        }
        white, black = users[game.white_id], users[game.black_id]
        expected = 1 / (1 + 10 ** ((black.play_rating - white.play_rating) / 400))
        score = 1 if result == "1-0" else 0 if result == "0-1" else 0.5
        delta = round(24 * (score - expected))
        white.play_rating = max(100, white.play_rating + delta)
        black.play_rating = max(100, black.play_rating - delta)
        white.save(update_fields=["play_rating"])
        black.save(update_fields=["play_rating"])
        game.ratings_applied = True


def settle_restricted_game(game):
    if game.mode not in LIVE_MODES or game.status not in ("waiting", "active"):
        return False
    restricted = set(
        active_bans().filter(user_id__in=[game.white_id, game.black_id]).values_list("user_id", flat=True)
    )
    if not restricted:
        return False
    result = "*"
    if game.mode == "tournament" and len(restricted) == 1 and game.white_id and game.black_id:
        result = "0-1" if game.white_id in restricted else "1-0"
    game.draw_offer_by = None
    finish(game, result, "fair_play")
    game.save()
    return True


def settle_banned_players():
    banned = active_bans().values("user_id")
    games = Game.objects.filter(
        Q(white_id__in=banned) | Q(black_id__in=banned), mode__in=LIVE_MODES, status__in=("active", "waiting")
    )
    for pk in list(games.values_list("pk", flat=True)):
        with transaction.atomic():
            game = Game.objects.select_for_update().filter(pk=pk).first()
            if game:
                settle_restricted_game(game)
    MatchTicket.objects.filter(user_id__in=banned, game__isnull=True).delete()


def expire_clock(game, *, playing=False):
    if playing and game.mode in LIVE_MODES and game.status == "active":
        lock_live_accounts([game.white_id, game.black_id])
    if settle_restricted_game(game):
        return
    if game.status != "active" or game.mode == "local" or not game.last_move_at:
        return
    board = board_of(game)
    elapsed = max(0, int((timezone.now() - game.last_move_at).total_seconds() * 1000))
    remaining = game.white_ms if board.turn else game.black_ms
    opening = game.mode == "tournament" and len(game.moves) < 2
    limit = min(remaining, 60000) if opening else remaining
    if elapsed >= limit:
        if board.turn:
            game.white_ms = 0
        else:
            game.black_ms = 0
        result = (
            "1/2-1/2" if board.has_insufficient_material(not board.turn) else ("0-1" if board.turn else "1-0")
        )
        finish(game, result, "no_show" if opening else "time")
        game.save()


def apply_move(game, move, board, now=None):
    now = now or timezone.now()
    if game.last_move_at and game.mode != "local":
        elapsed = max(0, int((now - game.last_move_at).total_seconds() * 1000))
        if board.turn:
            game.white_ms = max(0, game.white_ms - elapsed) + game.increment_ms
        else:
            game.black_ms = max(0, game.black_ms - elapsed) + game.increment_ms
    board.push(move)
    game.moves = [*game.moves, move.uci()]
    game.fen, game.last_move_at = board.fen(), now
    game.revision += 1
    game.draw_offer_by = None
    outcome = board.outcome()
    if outcome:
        finish(game, outcome.result(), outcome.termination.name.lower())


def game_payload(game, user):
    board = board_of(game)
    viewer = color_of(game, user)
    turn = "white" if board.turn else "black"
    trial, san = chess.Board(game.start_fen), []
    for uci in game.moves:
        move = chess.Move.from_uci(uci)
        san.append(trial.san(move))
        trial.push(move)

    def player(account, color):
        if account:
            return {
                "id": account.id,
                "name": account.display_name,
                "rating": account.play_rating,
                "kind": "human",
            }
        return {
            "id": None,
            "name": f"Stockfish · {game.ai_level}-daraja"
            if game.mode == "computer"
            else "Raqib kutilmoqda"
            if game.status == "waiting"
            else f"{color} tomon",
            "rating": None,
            "kind": "computer" if game.mode == "computer" else "empty",
        }

    return {
        "id": str(game.id),
        "mode": game.mode,
        "status": game.status,
        "fen": game.fen,
        "start_fen": game.start_fen,
        "moves": game.moves,
        "san": san,
        "result": game.result,
        "termination": game.termination,
        "white": player(game.white, "Oq"),
        "black": player(game.black, "Qora"),
        "viewer_color": viewer,
        "turn": turn,
        "premove": game.premove if game.status == "active" and viewer and viewer != turn else None,
        "white_ms": game.white_ms,
        "black_ms": game.black_ms,
        "last_move_at": game.last_move_at,
        "increment_ms": game.increment_ms,
        "server_now": timezone.now(),
        "revision": game.revision,
        "draw_offer_by": game.draw_offer_by_id,
        "rated": game.rated,
        "created_at": game.created_at,
        "tournament": str(game.tournament_id) if game.tournament_id else None,
        "tournament_info": {
            "id": str(game.tournament_id),
            "title": game.tournament.title,
            "round": game.round,
            "rounds": game.tournament.rounds,
            "status": game.tournament.status,
        }
        if game.tournament_id
        else None,
        "ready_at": game.last_move_at
        if game.mode == "tournament" and game.last_move_at and game.last_move_at > timezone.now()
        else None,
        "first_move_deadline": game.last_move_at
        + timedelta(milliseconds=min(game.white_ms if board.turn else game.black_ms, 60000))
        if game.mode == "tournament" and game.status == "active" and len(game.moves) < 2 and game.last_move_at
        else None,
        "check": board.is_check(),
        "can_claim_draw": board.can_claim_draw(),
    }


def time_control(data):
    seconds = integer(data.get("minutes", 10)) * 60
    increment = integer(data.get("increment", 5))
    if seconds not in (60, 180, 300, 600, 900, 1800) or increment not in (0, 2, 3, 5, 10, 15):
        raise ValidationError("Vaqt nazorati noto‘g‘ri.")
    return seconds * 1000, increment * 1000


@transaction.atomic
def create_game(user, data):
    mode = data.get("mode", "computer")
    if mode not in ("computer", "friend", "local"):
        raise ValidationError("O‘yin rejimi noto‘g‘ri.")
    if mode == "friend":
        lock_live_accounts([user.pk])
        require_live_play(user)
    color = data.get("color", "random")
    if color not in ("white", "black", "random"):
        raise ValidationError("Dona rangi noto‘g‘ri.")
    if color == "random":
        color = random.choice(["white", "black"])
    initial, increment = time_control(data)
    level = integer(data.get("level", 3))
    if not 1 <= level <= 6:
        raise ValidationError("Daraja 1 dan 6 gacha bo‘lsin.")
    game = Game(
        mode=mode,
        ai_level=level,
        initial_ms=initial,
        white_ms=initial,
        black_ms=initial,
        increment_ms=increment,
        status="waiting" if mode == "friend" else "active",
        last_move_at=timezone.now() if mode != "friend" else None,
    )
    if color == "white" or mode == "local":
        game.white = user
    else:
        game.black = user
    if mode == "computer" and color == "black":
        board = chess.Board()
        apply_move(game, computer_move(board, level), board)
    game.save()
    return game


@transaction.atomic
def join_game(user, pk):
    game = Game.objects.select_for_update().get(pk=pk)
    if game.mode == "friend" and game.status == "waiting":
        lock_live_accounts([user.pk, game.white_id, game.black_id])
        require_live_play(user)
        if settle_restricted_game(game):
            return game
    if color_of(game, user):
        return game
    if game.mode != "friend" or game.status != "waiting" or game.tournament_id:
        raise ValidationError("Bu o‘yinga qo‘shilib bo‘lmaydi.")
    if game.white_id:
        game.black = user
    else:
        game.white = user
    game.status, game.last_move_at = "active", timezone.now()
    game.save()
    return game


def play_turn(game, board, move, *, premove=False):
    queued = chess.Move.from_uci(game.premove) if game.premove else None
    game.premove = None
    moved_at = timezone.now()
    if not premove:
        sample_move(game, board, move, moved_at)
    apply_move(game, move, board, now=moved_at)
    if queued and game.status == "active" and queued in board.legal_moves:
        apply_move(game, queued, board, now=game.last_move_at)


@transaction.atomic
def move_game(user, pk, uci, revision):
    game = Game.objects.select_for_update().get(pk=pk)
    color = color_of(game, user)
    if not color:
        raise PermissionDenied("Bu o‘yinda siz ishtirokchi emassiz.")
    expire_clock(game, playing=True)
    if game.status == "finished" and game.termination in ("time", "no_show", "fair_play"):
        return game
    if game.status != "active":
        raise ValidationError("O‘yin hozir faol emas.")
    if game.mode == "tournament" and game.last_move_at and game.last_move_at > timezone.now():
        raise ValidationError("Tur boshlanishini kuting.")
    if revision != game.revision:
        raise ValidationError("Vaziyat yangilandi. Doskani yangilab yana yuring.")
    board = board_of(game)
    if game.mode != "local" and (board.turn != (color == "white")):
        raise ValidationError("Hozir raqibning navbati.")
    try:
        move = chess.Move.from_uci(uci)
    except ValueError:
        raise ValidationError("Yurish noto‘g‘ri.")
    if move not in board.legal_moves:
        raise ValidationError("Bu yurish qoidalarga mos emas.")
    play_turn(game, board, move)
    if game.mode == "computer" and game.status == "active":
        ai_move = computer_move(board, game.ai_level)
        apply_move(game, ai_move, board)
    game.save()
    return game


@transaction.atomic
def set_premove(user, pk, uci, ply):
    game = Game.objects.select_for_update().get(pk=pk)
    color = color_of(game, user)
    if not color:
        raise PermissionDenied("Bu partiyada siz ishtirokchi emassiz.")
    if game.mode not in LIVE_MODES:
        raise ValidationError("Bu rejimda serverga oldindan yurish berilmaydi.")
    expire_clock(game, playing=True)
    if game.status != "active" or (game.last_move_at and game.last_move_at > timezone.now()):
        return game
    board = board_of(game)
    my_turn = board.turn == (color == "white")
    current_ply = len(game.moves)
    if uci is None:
        if not my_turn and current_ply == ply:
            game.premove = None
            game.save(update_fields=["premove"])
        return game
    if not isinstance(uci, str) or len(uci) not in (4, 5):
        raise ValidationError("Yurish noto‘g‘ri.")
    try:
        move = chess.Move.from_uci(uci)
    except ValueError:
        raise ValidationError("Yurish noto‘g‘ri.")
    # The opponent can move between the last poll and this request. Charge
    # ordinary elapsed time in that case, and never carry intent to a later ply.
    if my_turn and current_ply == ply + 1:
        if move in board.legal_moves:
            play_turn(game, board, move, premove=True)
            game.save()
        return game
    if my_turn or current_ply != ply:
        return game
    if board.color_at(move.from_square) == (color == "white"):
        for opponent_move in list(board.legal_moves):
            board.push(opponent_move)
            possible = board.is_legal(move)
            board.pop()
            if possible:
                game.premove = move.uci()
                game.save(update_fields=["premove"])
                return game
    raise ValidationError("Bu yurishni oldindan belgilab bo‘lmaydi.")


@transaction.atomic
def game_action(user, pk, action):
    game = Game.objects.select_for_update().get(pk=pk)
    color = color_of(game, user)
    if not color:
        raise PermissionDenied("Bu o‘yinda siz ishtirokchi emassiz.")
    expire_clock(game, playing=True)
    if game.status == "finished":
        return game
    if action == "cancel" and game.status == "waiting":
        finish(game, "*", "cancelled")
    elif game.status != "active":
        raise ValidationError("O‘yin hali boshlanmagan.")
    elif action == "resign":
        finish(game, "0-1" if color == "white" else "1-0", "resignation")
    elif action == "offer_draw" and game.mode != "computer":
        game.draw_offer_by = user
        game.revision += 1
    elif action == "accept_draw" and game.draw_offer_by_id and game.draw_offer_by_id != user.pk:
        finish(game, "1/2-1/2", "agreement")
    elif action == "claim_draw" and board_of(game).can_claim_draw():
        finish(game, "1/2-1/2", "claim")
    else:
        raise ValidationError("Bu amalni hozir bajarib bo‘lmaydi.")
    game.save()
    return game


def export_pgn(game):
    pgn = chess.pgn.Game.from_board(board_of(game))
    pgn.headers.update(
        {
            "Event": game.tournament.title if game.tournament_id else "Rokirovka",
            "Site": "Rokirovka",
            "Date": game.created_at.strftime("%Y.%m.%d"),
            "White": game.white.display_name
            if game.white
            else "Stockfish"
            if game.mode == "computer"
            else "Oq tomon",
            "Black": game.black.display_name
            if game.black
            else "Stockfish"
            if game.mode == "computer"
            else "Qora tomon",
            "Result": game.result,
            "Round": str(game.round) if game.tournament_id else "?",
            "TimeControl": f"{game.initial_ms // 1000}+{game.increment_ms // 1000}"
            if game.mode != "local"
            else "-",
        }
    )
    return str(pgn)


def parse_pgn(text):
    if not isinstance(text, str) or not text.strip() or len(text) > 100000:
        raise ValidationError("100 000 belgidan oshmagan PGN matnini kiriting.")
    game = chess.pgn.read_game(io.StringIO(text))
    if not game or game.errors:
        raise ValidationError("PGN yozuvida xato bor. Yurishlar va sarlavhalarni tekshiring.")
    board = game.board()
    if not board.is_valid():
        raise ValidationError("Boshlang‘ich pozitsiya noto‘g‘ri.")
    moves, san = [], []
    for move in game.mainline_moves():
        if len(moves) >= 600:
            raise ValidationError("Partiya 600 yarim yurishdan oshmasin.")
        san.append(board.san(move))
        moves.append(move.uci())
        board.push(move)
    return {
        "start_fen": game.board().fen(),
        "moves": moves,
        "san": san,
        "headers": dict(game.headers),
        "fen": board.fen(),
    }


@transaction.atomic
def find_match(user, data):
    if user.is_guest:
        raise ValidationError("Ommaviy reytingli o‘yin uchun akkaunt yarating.")
    initial, increment = time_control(data)
    ticket, _ = MatchTicket.objects.get_or_create(
        user=user, defaults={"initial_ms": initial, "increment_ms": increment}
    )
    ticket = MatchTicket.objects.select_for_update().get(pk=ticket.pk)
    if ticket.game_id and ticket.game.status == "active":
        require_live_play(user)
        return ticket.game
    candidate = (
        MatchTicket.objects.select_for_update(skip_locked=True)
        .filter(
            game__isnull=True,
            initial_ms=initial,
            increment_ms=increment,
            updated_at__gte=timezone.now() - timedelta(minutes=2),
        )
        .exclude(user=user)
        .exclude(user_id__in=active_bans().values("user_id"))
        .order_by("updated_at")
        .first()
    )
    lock_live_accounts([user.pk, candidate.user_id] if candidate else [user.pk])
    require_live_play(user)
    if candidate and active_bans().filter(user_id=candidate.user_id).exists():
        candidate = None
    if candidate:
        white, black = random.sample([user, candidate.user], 2)
        game = Game.objects.create(
            white=white,
            black=black,
            mode="rated",
            rated=True,
            white_ms=initial,
            black_ms=initial,
            initial_ms=initial,
            increment_ms=increment,
            last_move_at=timezone.now(),
        )
        candidate.game = game
        candidate.save()
        ticket.game = game
    else:
        ticket.game = None
    ticket.initial_ms, ticket.increment_ms = initial, increment
    ticket.save()
    return ticket.game
