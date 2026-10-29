from datetime import timedelta

from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from apps.accounts.models import Account

from .models import DrillAttempt


class DrillTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_archive", verbosity=0)

    def setUp(self):
        self.user = Account.objects.create_user(username="player")
        self.client.force_login(self.user)

    def start(self, kind):
        response = self.client.post("/api/drills/", {"kind": kind}, content_type="application/json")
        self.assertEqual(response.status_code, 201, response.content)
        return response.json()

    def test_coordinates_score_is_computed_from_issued_questions(self):
        data = self.start("coordinates")
        for index in range(10):
            data = self.client.post(
                f"/api/drills/{data['id']}/answer/",
                {"answer": data["target"], "step": index, "score": 9999},
                content_type="application/json",
            ).json()
        self.assertTrue(data["finished"])
        self.assertEqual(data["score"], 10)
        self.assertEqual(self.client.get("/api/dashboard/").json()["drills_played"], 1)

    def test_stale_and_foreign_answers_are_rejected(self):
        data = self.start("coordinates")
        url = f"/api/drills/{data['id']}/answer/"
        answer = {"answer": data["target"], "step": 0}
        self.client.post(url, answer, content_type="application/json")
        self.assertEqual(self.client.post(url, answer, content_type="application/json").status_code, 400)
        other = Account.objects.create_user(username="other")
        self.client.force_login(other)
        self.assertEqual(self.client.get(f"/api/drills/{data['id']}/").status_code, 404)

    def test_knight_rejects_teleport_and_finishes_a_legal_route(self):
        data = self.start("knight")
        self.assertEqual(
            self.client.post(
                f"/api/drills/{data['id']}/answer/",
                {"answer": "h8", "step": 0},
                content_type="application/json",
            ).status_code,
            400,
        )
        for index, square in enumerate(["c2", "e3", "g4", "e5", "f7", "h8"]):
            response = self.client.post(
                f"/api/drills/{data['id']}/answer/",
                {"answer": square, "step": index},
                content_type="application/json",
            )
            self.assertEqual(response.status_code, 200, response.content)
            data = response.json()
        self.assertTrue(data["finished"])
        self.assertEqual(data["score"], 100)

    def test_memory_enforces_preview_time_and_hides_fen_afterwards(self):
        data = self.start("memory")
        url = f"/api/drills/{data['id']}/answer/"
        self.assertEqual(
            self.client.post(url, {"answer": "p", "step": 0}, content_type="application/json").status_code,
            400,
        )
        attempt = DrillAttempt.objects.get(challenge_id=data["id"])
        answer = attempt.challenge["questions"][0]["answer"]
        attempt.challenge["question_started"] = (timezone.now() - timedelta(seconds=6)).isoformat()
        attempt.save()
        hidden = self.client.get(f"/api/drills/{data['id']}/").json()
        self.assertTrue(hidden["hide_pieces"])
        self.assertEqual(hidden["fen"].split()[0], "8/8/8/8/8/8/8/8")
        response = self.client.post(url, {"answer": answer, "step": 0}, content_type="application/json")
        self.assertEqual(response.json()["score"], 1)

    def test_guess_uses_real_archive_and_does_not_expose_answer(self):
        data = self.start("guess")
        self.assertEqual(len(data["choices"]), 3)
        self.assertNotIn("answer", data)
        from apps.archive.models import MasterGame

        self.assertTrue(MasterGame.objects.filter(source_url=data["source_url"]).exists())
        attempt = DrillAttempt.objects.get(challenge_id=data["id"])
        answer = attempt.challenge["questions"][0]["answer"]
        result = self.client.post(
            f"/api/drills/{data['id']}/answer/",
            {"answer": answer, "step": 0},
            content_type="application/json",
        ).json()
        self.assertEqual(result["score"], 1)
        self.assertIn("Asl partiyada", result["feedback"]["message"])

    def test_hanging_questions_only_accept_computed_unprotected_targets(self):
        data = self.start("hanging")
        attempt = DrillAttempt.objects.get(challenge_id=data["id"])
        for index, q in enumerate(attempt.challenge["questions"]):
            self.assertTrue(q["answers"])
            data = self.client.post(
                f"/api/drills/{data['id']}/answer/",
                {"answer": q["answers"][0], "step": index},
                content_type="application/json",
            ).json()
        self.assertTrue(data["finished"])
        self.assertEqual(data["score"], 6)
