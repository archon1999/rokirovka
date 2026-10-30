from datetime import timedelta

import chess
from django.core.management import call_command
from django.test import Client, TestCase
from django.utils import timezone

from apps.academy.models import Bookmark, GlossaryTerm, Lesson, LessonProgress
from apps.accounts.models import Account
from apps.training.models import TrainingRun


class AcademyTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_academy", verbosity=0)
        cls.user = Account.objects.create_user(username="learner", password="Unique-chess-pass-82")

    def setUp(self):
        self.client.force_login(self.user)

    def test_all_thirty_lessons_have_valid_exercises_and_real_text(self):
        self.assertEqual(Lesson.objects.count(), 30)
        self.assertEqual(Lesson.objects.filter(stage__slug="poydevor").count(), 5)
        for lesson in Lesson.objects.all():
            self.assertGreaterEqual(len(lesson.sections), 4)
            self.assertGreater(sum(len(s["text"].split()) for s in lesson.sections), 100)
            self.assertTrue(all(s["title"].strip() and s["text"].strip() for s in lesson.sections))
            self.assertGreater(len(lesson.exercises), 0)
            for ex in lesson.exercises:
                board = chess.Board(ex["fen"])
                self.assertTrue(board.is_valid(), lesson.slug)
                for uci in ex["moves"]:
                    self.assertIn(chess.Move.from_uci(uci), board.legal_moves, lesson.slug)
                    if ex["rule"] == "mate":
                        trial = board.copy()
                        trial.push_uci(uci)
                        self.assertTrue(trial.is_checkmate(), lesson.slug)

    def test_catalog_is_public_and_answers_are_not_exposed(self):
        public = Client()
        self.assertEqual(len(public.get("/api/curriculum/").json()), 6)
        lesson = public.get("/api/lessons/doska-va-rux/").json()
        self.assertNotIn("moves", lesson["exercises"][0])

    def test_wrong_answer_does_not_complete_lesson(self):
        lesson = Lesson.objects.get(slug="doska-va-rux")
        response = self.client.post(
            "/api/lessons/doska-va-rux/answer/",
            {"exercise_id": lesson.exercises[0]["id"], "move": "a1a2"},
            content_type="application/json",
        )
        self.assertFalse(response.json()["correct"])
        self.assertFalse(response.json()["completed"])
        self.assertIsNone(LessonProgress.objects.get(user=self.user, lesson=lesson).completed_at)

    def test_successful_answer_saves_progress_and_schedules_review(self):
        lesson = Lesson.objects.get(slug="doska-va-rux")
        body = {"exercise_id": lesson.exercises[0]["id"], "move": "a1a4"}
        result = self.client.post(
            "/api/lessons/doska-va-rux/answer/", body, content_type="application/json"
        ).json()
        self.assertTrue(result["correct"])
        self.assertTrue(result["completed"])
        self.assertEqual(len(result["solved"]), 1)
        self.client.post("/api/lessons/doska-va-rux/answer/", body, content_type="application/json")
        progress = LessonProgress.objects.get(user=self.user, lesson=lesson)
        self.assertEqual(len(progress.solved), 1)
        self.assertGreater(progress.review_due, timezone.now())

    def test_review_requires_fresh_correct_evidence_and_due_date(self):
        lesson = Lesson.objects.get(slug="doska-va-rux")
        progress = LessonProgress.objects.create(
            user=self.user,
            lesson=lesson,
            completed_at=timezone.now(),
            review_due=timezone.now() + timedelta(days=1),
        )
        url = f"/api/lessons/{lesson.slug}/review/"
        data = {"answers": {lesson.exercises[0]["id"]: "a1a4"}}
        self.assertEqual(self.client.post(url, data, content_type="application/json").status_code, 400)
        progress.review_due = timezone.now() - timedelta(minutes=1)
        progress.save()
        self.assertTrue(self.client.post(url, data, content_type="application/json").json()["correct"])
        progress.refresh_from_db()
        self.assertEqual(progress.review_level, 1)

    def test_another_user_cannot_see_progress_or_bookmarks(self):
        LessonProgress.objects.create(
            user=self.user, lesson=Lesson.objects.first(), completed_at=timezone.now()
        )
        Bookmark.objects.create(user=self.user, kind="resource", slug="fischer-teaches")
        other = Account.objects.create_user(username="other")
        self.client.force_login(other)
        self.assertEqual(self.client.get("/api/dashboard/").json()["completed_lessons"], 0)
        self.assertEqual(self.client.get("/api/bookmarks/").json(), [])

    def test_seed_preserves_learner_state(self):
        progress = LessonProgress.objects.create(
            user=self.user, lesson=Lesson.objects.first(), solved=["example"]
        )
        term = GlossaryTerm.objects.get(english="Double check")
        term.term = "Ikki shoh"
        term.save(update_fields=["term"])
        for _ in range(2):
            call_command("seed_academy", verbosity=0)
        progress.refresh_from_db()
        self.assertEqual(progress.solved, ["example"])
        self.assertEqual(Lesson.objects.count(), 30)
        term.refresh_from_db()
        self.assertEqual(term.term, "Qo‘sh shax")
        self.assertEqual(GlossaryTerm.objects.filter(english="Double check").count(), 1)
        self.assertFalse(GlossaryTerm.objects.filter(term="Ikki shoh").exists())

    def test_guest_upgrade_preserves_identity_and_progress(self):
        self.client.logout()
        response = self.client.post("/api/session/guest/", {}, content_type="application/json")
        user_id = response.json()["user"]["id"]
        guest = Account.objects.get(pk=user_id)
        self.assertFalse(guest.has_usable_password())
        LessonProgress.objects.create(user=guest, lesson=Lesson.objects.first(), solved=["one"])
        result = self.client.post(
            "/api/auth/register/",
            {"name": "Shaxmatchi", "email": "player@example.com", "password": "Wonderful-chess-32!"},
            content_type="application/json",
        )
        self.assertEqual(result.status_code, 201, result.content)
        self.assertEqual(result.json()["user"]["id"], user_id)
        self.assertFalse(result.json()["user"]["is_guest"])
        self.assertEqual(LessonProgress.objects.filter(user_id=user_id).count(), 1)

    def test_email_uniqueness_is_case_insensitive(self):
        Account.objects.create_user(username="email-owner", email="unique@example.com")
        self.client.logout()
        response = self.client.post(
            "/api/auth/register/",
            {"name": "Chess Player", "email": "UNIQUE@example.com", "password": "Wonderful-chess-32!"},
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)

    def test_csrf_protects_guest_login_registration_and_authenticated_mutations(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(
            client.post("/api/session/guest/", {}, content_type="application/json").status_code, 403
        )
        csrf = client.get("/api/session/").json()["csrf"]
        response = client.post(
            "/api/session/guest/", {}, content_type="application/json", HTTP_X_CSRFTOKEN=csrf
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            client.post(
                "/api/bookmarks/",
                {"kind": "resource", "slug": "fischer-teaches"},
                content_type="application/json",
            ).status_code,
            403,
        )
        self.assertEqual(
            client.post("/api/auth/login/", {}, content_type="application/json").status_code, 403
        )

    def test_anonymous_cannot_write_progress(self):
        self.client.logout()
        response = self.client.post("/api/lessons/doska-va-rux/answer/", {}, content_type="application/json")
        self.assertEqual(response.status_code, 403)

    def test_bookmark_rejects_nonexistent_target(self):
        self.assertEqual(
            self.client.post(
                "/api/bookmarks/", {"kind": "resource", "slug": "missing"}, content_type="application/json"
            ).status_code,
            400,
        )

    def test_daily_goal_validation(self):
        response = self.client.patch("/api/preferences/", {"daily_goal": -1}, content_type="application/json")
        self.assertEqual(response.status_code, 400)

    def test_search_finds_lessons_and_resources(self):
        self.assertTrue(self.client.get("/api/search/?q=Rux").json())
        self.assertTrue(self.client.get("/api/search/?q=Silman").json())

    def test_dashboard_recommends_next_uncompleted_lesson(self):
        first = Lesson.objects.first()
        LessonProgress.objects.create(user=self.user, lesson=first, completed_at=timezone.now())
        data = self.client.get("/api/dashboard/").json()
        self.assertNotEqual(data["continue_lesson"]["slug"], first.slug)
        self.assertEqual(data["continue_lesson"]["slug"], "fil-va-diagonal")

    def test_dashboard_resumes_only_my_latest_available_personal_training(self):
        older = TrainingRun.objects.create(user=self.user, mode="practice", score=2)
        TrainingRun.objects.filter(pk=older.pk).update(created_at=timezone.now() - timedelta(minutes=1))
        latest = TrainingRun.objects.create(
            user=self.user, mode="storm", expires_at=timezone.now() + timedelta(minutes=2)
        )
        TrainingRun.objects.create(user=self.user, mode="streak", finished=True)
        TrainingRun.objects.create(
            user=self.user, mode="storm", expires_at=timezone.now() - timedelta(seconds=1)
        )
        TrainingRun.objects.create(user=self.user, mode="race")
        other = Account.objects.create_user(username="other-solver")
        private = TrainingRun.objects.create(user=other, mode="practice")
        data = self.client.get("/api/dashboard/").json()
        self.assertEqual(data["continue_training"]["id"], str(latest.id))
        self.assertIn(str(latest.id), data["continue_training"]["url"])
        self.assertNotIn(str(private.id), [item["id"] for item in data["history"]])
        self.assertIn(str(older.id), [item["id"] for item in data["history"]])

    def test_dashboard_expired_training_stays_in_history_without_resume(self):
        run = TrainingRun.objects.create(
            user=self.user,
            mode="storm",
            score=3,
            mistakes=1,
            expires_at=timezone.now() - timedelta(seconds=1),
        )
        data = self.client.get("/api/dashboard/").json()
        self.assertIsNone(data["continue_training"])
        item = data["history"][0]
        self.assertEqual(item["id"], str(run.id))
        self.assertTrue(item["finished"])
        self.assertEqual(item["score"], 3)
        self.assertEqual(item["mistakes"], 1)
        self.assertEqual(item["url"], f"/puzzles?mode=storm&run={run.id}")

    def test_dashboard_completed_training_is_reviewable_without_resume(self):
        run = TrainingRun.objects.create(user=self.user, mode="daily", score=1, finished=True)
        data = self.client.get("/api/dashboard/").json()
        self.assertIsNone(data["continue_training"])
        self.assertEqual(data["history"][0]["id"], str(run.id))
        self.assertTrue(data["history"][0]["finished"])
