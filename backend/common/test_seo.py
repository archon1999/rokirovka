import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

from django.core.management import call_command
from django.test import TestCase, override_settings

from apps.academy.models import Guide, Lesson
from common.seo import ORIGIN, head_tags, metadata


class SeoTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for command in ["seed_academy", "seed_archive", "seed_studies"]:
            call_command(command, stdout=io.StringIO())

    def test_robots_is_text_and_does_not_block_rendering_resources(self):
        response = self.client.get("/robots.txt")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response["Content-Type"].startswith("text/plain"))
        self.assertContains(response, "Sitemap: https://rokirovka.uz/sitemap.xml")
        self.assertNotContains(response, "Disallow: /api/")

    def test_sitemap_only_contains_existing_published_public_canonicals(self):
        response = self.client.get("/sitemap.xml")
        root = ElementTree.fromstring(response.content)
        urls = [node.text for node in root.findall("{*}url/{*}loc")]
        self.assertEqual(len(urls), len(set(urls)))
        self.assertGreater(len(urls), 100)
        for url in urls:
            self.assertTrue(url.startswith(ORIGIN + "/"))
            meta = metadata(url.removeprefix(ORIGIN))
            self.assertEqual(meta["status"], 200, url)
            self.assertEqual(meta["canonical"], url)
            self.assertTrue(meta["robots"].startswith("index"), url)
        self.assertNotIn(ORIGIN + "/login", urls)
        self.assertNotIn(ORIGIN + "/dashboard", urls)
        hidden = Lesson.objects.first()
        hidden.is_published = False
        hidden.save()
        self.assertNotContains(self.client.get("/sitemap.xml"), ORIGIN + "/learn/" + hidden.slug + "<")

    def test_per_page_metadata_and_noindex_for_unknown_private_and_query_pages(self):
        guide = Guide.objects.first()
        meta = metadata("/guides/" + guide.slug)
        self.assertIn(guide.title, meta["title"])
        self.assertEqual(meta["structured"]["@graph"][-1]["headline"], guide.title)
        game = metadata("/analysis?master=nakamura-sindarov-2026-clutch-chess&ply=45")
        self.assertIn("Sindarov", game["title"])
        self.assertNotIn("ply", game["canonical"])
        self.assertTrue(game["robots"].startswith("index"))
        for path in ["/login", "/register", "/dashboard", "/puzzles?run=secret", "/analysis?fen=private"]:
            self.assertTrue(metadata(path)["robots"].startswith("noindex"), path)
        mixed = metadata("/analysis?master=nakamura-sindarov-2026-clutch-chess&fen=private")
        self.assertTrue(mixed["robots"].startswith("noindex"))
        archived = metadata("/uzbekistan/players/nadirjanova")
        self.assertEqual(archived["status"], 200)
        self.assertTrue(archived["robots"].startswith("noindex"))
        for path in ["/missing", "/guides/missing", "/analysis?master=missing"]:
            self.assertEqual(metadata(path)["status"], 404)

    def test_html_has_real_status_canonical_safe_json_and_no_duplicate_description(self):
        with TemporaryDirectory() as temp:
            template = Path(temp) / "index.html"
            template.write_text(
                '<html><head><title>old</title><meta name="description" content="old" /></head><body><div id="root"></div></body></html>',
                encoding="utf8",
            )
            with override_settings(FRONTEND_INDEX_PATH=str(template)):
                response = self.client.get("/uzbekistan/players/sindarov")
                self.assertEqual(response.status_code, 200)
                self.assertContains(response, "Javohir Sindarov")
                text = response.content.decode()
                self.assertEqual(text.count('name="description"'), 1)
                self.assertContains(
                    response, 'rel="canonical" href="https://rokirovka.uz/uzbekistan/players/sindarov"'
                )
                self.assertEqual(self.client.get("/fake-path").status_code, 404)
        payload = metadata("/")
        payload["title"] = '</title><script>alert("x")</script>'
        payload["structured"]["@graph"][0]["name"] = "</script><script>bad()</script>"
        tags = head_tags(payload)
        self.assertNotIn("<script>alert", tags)
        self.assertNotIn("<script>bad", tags)
        structured = tags.split('type="application/ld+json">', 1)[1].split("</script>", 1)[0]
        self.assertIn("</script>", json.loads(structured)["@graph"][0]["name"])

    def test_descriptor_rejects_external_targets_and_preserves_unknown_status(self):
        self.assertEqual(self.client.get("/api/seo/", {"path": "https://evil.test/"}).status_code, 400)
        self.assertEqual(self.client.get("/api/seo/", {"path": "/missing"}).json()["status"], 404)

    def test_head_retains_document_security_metadata_and_discovery_headers(self):
        with TemporaryDirectory() as temp:
            template = Path(temp) / "index.html"
            template.write_text("<html><head></head><body></body></html>", encoding="utf8")
            with override_settings(FRONTEND_INDEX_PATH=str(template)):
                for path in ["/analysis", "/analysis?master=morphy-opera-1858", "/robots.txt", "/sitemap.xml"]:
                    get = self.client.get(path)
                    head = self.client.head(path)
                    self.assertEqual(head.status_code, 200, path)
                    self.assertEqual(head.content, b"", path)
                    self.assertEqual(head["Content-Type"], get["Content-Type"])
                    self.assertEqual(head["Cross-Origin-Opener-Policy"], "same-origin")
