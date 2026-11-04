from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.cache import cache
from django.test import Client, TestCase
from django.urls import resolve
from django.utils import timezone

from apps.play.models import Game
from common import seo

from .models import Account, DailyVisitCount


class VisitCollectionTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = Client(enforce_csrf_checks=True)
        self.payload = {"section": "home", "source": "search", "new_visit": True}

    def record(self, **headers):
        token = self.client.get("/api/session/").json()["csrf"]
        return self.client.post(
            "/api/visits/", self.payload, content_type="application/json",
            headers={"X-CSRFToken": token, "User-Agent": "Mozilla/5.0 Android Mobile Chrome/120", **headers},
        )

    def test_anonymous_visits_are_counted_without_creating_accounts(self):
        self.assertEqual(self.client.post("/api/visits/", self.payload, content_type="application/json").status_code, 403)
        self.assertEqual(self.record().status_code, 204)
        self.payload["new_visit"] = False
        self.assertEqual(self.record().status_code, 204)
        row = DailyVisitCount.objects.get()
        self.assertEqual((row.audience, row.device, row.browser, row.source), ("anonymous", "mobile", "chrome", "search"))
        self.assertEqual((row.page_views, row.visits), (2, 1))
        self.assertFalse(Account.objects.exists())

    def test_guest_activity_updates_its_profile_and_signed_in_members_are_excluded(self):
        guest = Account.objects.create(username="guest", is_guest=True)
        self.client.force_login(guest)
        self.assertEqual(self.record().status_code, 204)
        guest.refresh_from_db()
        self.assertIsNotNone(guest.guest_last_seen_at)
        self.assertEqual(guest.guest_page_views, 1)
        self.client.force_login(Account.objects.create(username="member"))
        self.assertEqual(self.record().status_code, 204)
        self.assertEqual(DailyVisitCount.objects.get().audience, "guest")

    def test_privacy_preferences_and_bots_skip_collection(self):
        for headers in ({"DNT": "1"}, {"Sec-GPC": "1"}, {"User-Agent": "Googlebot"}):
            with self.subTest(headers=headers):
                self.assertEqual(self.record(**headers).status_code, 204)
        self.payload["referrer"] = "https://example.test/private"
        self.assertEqual(self.record().status_code, 400)
        self.assertFalse(DailyVisitCount.objects.exists())


class VisitorAdminTests(TestCase):
    def test_anonymous_and_non_superuser_sessions_cannot_open_report(self):
        api_url = "/api/admin/visitors/"
        self.assertRedirects(self.client.get("/admin/"), "/login?next=/admin/", fetch_redirect_response=False)
        self.assertEqual(self.client.get(api_url).status_code, 403)
        self.assertEqual(resolve("/admin/accounts/account/").func, seo.document)
        roles = [
            {"is_staff": True},
            {"is_superuser": True},
            {"is_guest": True, "is_staff": True, "is_superuser": True},
            {"is_active": False, "is_staff": True, "is_superuser": True},
        ]
        for index, role in enumerate(roles):
            with self.subTest(role=role):
                self.client.force_login(Account.objects.create(username=f"blocked-{index}", **role))
                self.assertEqual(self.client.get(api_url).status_code, 403)
                with TemporaryDirectory() as directory:
                    index = Path(directory) / "index.html"
                    index.write_text("<html><head></head></html>", encoding="utf8")
                    with self.settings(FRONTEND_INDEX_PATH=index):
                        self.assertEqual(
                            self.client.get("/admin/visitors/").status_code,
                            403 if role.get("is_active", True) and not role.get("is_guest") else 302,
                        )

    def test_superuser_signs_in_with_site_email_and_gets_private_report(self):
        superuser = Account.objects.create_superuser("generated", "admin@example.test", "test-only-password")
        guest = Account.objects.create(username="guest", is_guest=True, guest_page_views=4)
        Game.objects.create(white=guest, black=guest)
        Game.objects.create(black=guest)
        today = timezone.localdate()
        for offset in (0, 10):
            DailyVisitCount.objects.create(
                day=today - timedelta(days=offset), audience="anonymous", section="home",
                device="desktop", browser="firefox", source="direct", page_views=4, visits=2,
            )
        session = self.client.post("/api/auth/login/", {
            "email": superuser.email, "password": "test-only-password",
        }, content_type="application/json")
        self.assertEqual(session.status_code, 200)
        self.assertTrue(session.json()["user"]["can_access_admin"])
        response = self.client.get("/api/admin/visitors/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        data = response.json()
        self.assertEqual((data["guest_count"], data["new_guests"]), (1, 1))
        self.assertEqual(data["audiences"][0]["sessions"], 2)
        self.assertEqual(data["daily"][-1]["views"], 4)
        self.assertEqual(data["guest_profiles"][0]["games"], 2)
        self.assertEqual(data["guest_profiles"][0]["page_views"], 4)
        self.assertNotIn("email", data["guest_profiles"][0])
        self.assertEqual(self.client.get("/api/admin/visitors/?days=30").json()["audiences"][0]["sessions"], 4)
        self.assertEqual(data["guest_page"], 1)
        self.assertEqual(data["guest_pages"], 1)
        with TemporaryDirectory() as directory:
            index = Path(directory) / "index.html"
            index.write_text('<html><head></head><body><div id="root"></div></body></html>', encoding="utf8")
            with self.settings(FRONTEND_INDEX_PATH=index):
                page = self.client.get("/admin/")
                self.assertContains(page, '<div id="root"></div>')
                self.assertIn("noindex", page["X-Robots-Tag"])
                self.assertIn("no-store", page["Cache-Control"])
