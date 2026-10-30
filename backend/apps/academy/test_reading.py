import chess
from django.core.management import call_command
from django.test import TestCase

from apps.accounts.models import Account

from .models import GlossaryTerm, Guide, Lesson, LessonProgress, Resource
from .special_moves import CASTLING, CASTLING_BLOCKED, EN_PASSANT, EN_PASSANT_PIN, PROMOTION_QUEEN


class ReadingTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_academy", verbosity=0)

    def test_fifteen_original_guides_have_substantive_reading_and_actions(self):
        self.assertEqual(Guide.objects.count(), 15)
        for guide in Guide.objects.all():
            self.assertGreaterEqual(len(guide.sections), 4)
            self.assertGreater(sum(len(section["text"].split()) for section in guide.sections), 200)
            self.assertEqual(len(guide.takeaways), 3)
            self.assertTrue(all(link["to"].startswith("/") for link in guide.links))
        data = self.client.get("/api/guides/").json()
        self.assertEqual(len(data), 15)
        self.assertNotIn("sections", data[0])

    def test_every_study_line_is_legal_and_notation_matches_the_board(self):
        examples = []
        for guide in Guide.objects.all():
            for section in guide.sections:
                for example in section.get("examples", []):
                    board = chess.Board(example["fen"])
                    self.assertTrue(board.is_valid(), example["title"])
                    self.assertEqual(len(example["moves"]), len(example["san"]))
                    for uci, san in zip(example["moves"], example["san"]):
                        move = chess.Move.from_uci(uci)
                        self.assertIn(move, board.legal_moves, example["title"])
                        self.assertEqual(board.san(move), san)
                        board.push(move)
                    examples.append(example)
        self.assertGreaterEqual(len(examples), 10)
        guide = Guide.objects.get(slug="mot-pat-durang")
        mate, pat = guide.sections[1]["examples"]
        boards = []
        for example in [mate, pat]:
            board = chess.Board(example["fen"])
            for move in example["moves"]:
                board.push_uci(move)
            boards.append(board)
        self.assertTrue(boards[0].is_checkmate())
        self.assertTrue(boards[1].is_stalemate())

    def test_every_guide_has_a_self_check_and_truthful_catalog_counts(self):
        summaries = {item["slug"]: item for item in self.client.get("/api/guides/").json()}
        for guide in Guide.objects.all():
            questions = [section["check"] for section in guide.sections if "check" in section]
            self.assertEqual(len(questions), 1, guide.slug)
            for question in questions:
                self.assertIn(question["answer"], range(len(question["choices"])))
                self.assertGreaterEqual(len(question["choices"]), 3)
                self.assertGreater(len(question["explanation"].split()), 10)
            self.assertEqual(summaries[guide.slug]["check_count"], len(questions))
            self.assertEqual(
                summaries[guide.slug]["example_count"],
                sum(len(s.get("examples", [])) for s in guide.sections),
            )

    def test_study_routes_themes_and_glossary_links_resolve_to_published_content(self):
        slugs = set(Guide.objects.filter(is_published=True).values_list("slug", flat=True))
        for stage in self.client.get("/api/curriculum/").json():
            self.assertIn(stage["study_plan"]["guide"], slugs)
            self.assertEqual(len(stage["study_plan"]["routine"]), 3)
        for topic in self.client.get("/api/training/").json()["themes"]:
            if topic["key"] != "all":
                self.assertIn(topic["guide"], slugs)
                self.assertTrue(topic["description"])
        self.assertEqual(GlossaryTerm.objects.count(), 72)
        for term in self.client.get("/api/glossary/").json():
            if term["guide"]:
                self.assertIn(term["guide"], slugs)
        for book in self.client.get("/api/resources/").json():
            if book["kind"] == "book":
                self.assertTrue(book["study_note"])

    def test_related_reading_is_curated_and_excludes_unpublished_guides(self):
        url = "/api/guides/endshpil-hisoblash/"
        data = self.client.get(url).json()
        self.assertEqual(data["related"][0]["slug"], "shoh-va-piyoda")
        Guide.objects.filter(slug="shoh-va-piyoda").update(is_published=False)
        self.assertNotIn("shoh-va-piyoda", [g["slug"] for g in self.client.get(url).json()["related"]])
        term = next(t for t in self.client.get("/api/glossary/").json() if t["term"] == "Kvadrat qoidasi")
        self.assertIsNone(term["guide"])

    def test_content_reseed_preserves_completed_exercises_and_saved_reading(self):
        user = Account.objects.create_user(username="existing-learner")
        lesson = Lesson.objects.get(slug="doska-va-rux")
        solved = [item["id"] for item in lesson.exercises]
        progress = LessonProgress.objects.create(user=user, lesson=lesson, solved=solved, attempts=3)
        self.client.force_login(user)
        self.client.post(
            "/api/bookmarks/", {"kind": "guide", "slug": "birinchi-hafta"}, content_type="application/json"
        )
        call_command("seed_academy", verbosity=0)
        progress.refresh_from_db()
        lesson.refresh_from_db()
        self.assertEqual(progress.solved, solved)
        self.assertEqual(progress.attempts, 3)
        self.assertEqual([item["id"] for item in lesson.exercises], solved)
        self.assertTrue(self.client.get("/api/guides/birinchi-hafta/").json()["saved"])
        self.assertEqual(Guide.objects.count(), 15)
        self.assertEqual(Resource.objects.filter(kind="book").count(), 7)

    def test_castling_diagrams_distinguish_attacked_paths_and_rook_rights(self):
        board = chess.Board(CASTLING["fen"])
        for uci in CASTLING["moves"]:
            board.push_uci(uci)
        for square, symbol in [(chess.G1, "K"), (chess.F1, "R"), (chess.C8, "k"), (chess.D8, "r")]:
            self.assertEqual(board.piece_at(square).symbol(), symbol)
        blocked = chess.Board(CASTLING_BLOCKED["fen"])
        self.assertFalse(blocked.is_check())
        self.assertTrue(blocked.is_attacked_by(chess.BLACK, chess.F1))
        self.assertNotIn(chess.Move.from_uci("e1g1"), blocked.legal_moves)
        long = chess.Board("1r2k3/8/8/8/8/8/8/R3K3 w Q - 0 1")
        self.assertTrue(long.is_attacked_by(chess.BLACK, chess.B1))
        self.assertIn(chess.Move.from_uci("e1c1"), long.legal_moves)
        returned = chess.Board(CASTLING["fen"])
        for san in ["Rh2", "Kf7", "Rh1", "Ke8"]:
            returned.push_san(san)
        self.assertFalse(returned.has_kingside_castling_rights(chess.WHITE))
        self.assertTrue(returned.has_queenside_castling_rights(chess.WHITE))

    def test_en_passant_diagrams_require_immediate_reply_and_king_safety(self):
        board = chess.Board(EN_PASSANT["fen"])
        board.push_uci(EN_PASSANT["moves"][0])
        capture = chess.Move.from_uci(EN_PASSANT["moves"][1])
        self.assertTrue(board.is_en_passant(capture))
        self.assertIn(capture, board.legal_moves)
        delayed = board.copy()
        for san in ["Kf2", "Kf7"]:
            delayed.push_san(san)
        self.assertNotIn(capture, delayed.legal_moves)
        board.push(capture)
        self.assertIsNone(board.piece_at(chess.D5))
        self.assertEqual(board.piece_at(chess.D6).symbol(), "P")
        pinned = chess.Board(EN_PASSANT_PIN["fen"])
        self.assertTrue(pinned.is_valid())
        self.assertTrue(pinned.has_pseudo_legal_en_passant())
        self.assertFalse(pinned.has_legal_en_passant())

    def test_promotion_comparison_really_changes_stalemate(self):
        position = chess.Board(PROMOTION_QUEEN["fen"])
        for choice in "qrbn":
            self.assertIn(chess.Move.from_uci("c7c8" + choice), position.legal_moves)
        queen = position.copy()
        queen.push_san("c8=Q")
        self.assertFalse(queen.is_check())
        self.assertTrue(queen.is_stalemate())
        rook = position.copy()
        rook.push_san("c8=R")
        self.assertFalse(rook.is_stalemate())
        self.assertIn(chess.Move.from_uci("a7a6"), rook.legal_moves)
        guide = self.client.get("/api/guides/maxsus-yurishlar/").json()
        self.assertEqual(guide["example_count"], 6)
        self.assertEqual(guide["check_count"], 1)

    def test_guide_bookmarks_are_persistent_and_private(self):
        first = Account.objects.create_user(username="reader-one")
        second = Account.objects.create_user(username="reader-two")
        self.client.force_login(first)
        data = {"kind": "guide", "slug": "birinchi-hafta"}
        self.assertTrue(
            self.client.post("/api/bookmarks/", data, content_type="application/json").json()["saved"]
        )
        self.assertTrue(self.client.get("/api/guides/birinchi-hafta/").json()["saved"])
        self.client.force_login(second)
        self.assertFalse(self.client.get("/api/guides/birinchi-hafta/").json()["saved"])

    def test_unpublished_guides_are_hidden_and_published_guides_are_searchable(self):
        guide = Guide.objects.get(slug="xatodan-rejaga")
        self.assertTrue(
            any(
                item["url"] == "/guides/xatodan-rejaga"
                for item in self.client.get("/api/search/?q=tahlil").json()
            )
        )
        guide.is_published = False
        guide.save()
        self.assertEqual(self.client.get("/api/guides/xatodan-rejaga/").status_code, 404)
        self.assertFalse(any(item["slug"] == guide.slug for item in self.client.get("/api/guides/").json()))

    def test_lesson_navigation_follows_curriculum_order(self):
        first = self.client.get("/api/lessons/doska-va-rux/").json()
        self.assertIsNone(first["previous_lesson"])
        self.assertEqual(first["next_lesson"]["slug"], "fil-va-diagonal")
        # Every linked successor must lead back to the same lesson.
        following = self.client.get("/api/lessons/" + first["next_lesson"]["slug"] + "/").json()
        self.assertEqual(following["previous_lesson"]["slug"], first["slug"])

    def test_search_accepts_keyboard_apostrophes_and_opens_the_matched_book(self):
        data = self.client.get("/api/search/?q=bog%27lash").json()
        self.assertTrue(any(item["url"] == "/guides/taktik-naqshlar" for item in data))
        books = self.client.get("/api/search/?q=Fischer").json()
        match = next(item for item in books if item["kind"] == "Kutubxona")
        self.assertIn("tab=book", match["url"])
        self.assertIn("q=", match["url"])
