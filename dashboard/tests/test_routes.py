import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app import create_app

STATIC = Path(__file__).resolve().parent.parent / "static"


class NotFound(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(create_app())

    def test_browser_404_for_unknown_slug(self):
        response = self.client.get(
            "/missing-page", headers={"accept": "text/html,application/xhtml+xml"}
        )
        self.assertEqual(response.status_code, 404)
        self.assertIn("text/html", response.headers["content-type"])
        self.assertIn("Page not found", response.text)
        self.assertIn("/missing-page", response.text)
        self.assertIn("m3.css", response.text)

    def test_browser_404_for_shortcut_and_nested_path(self):
        for path in ("/go/nope", "/some/deep/missing"):
            response = self.client.get(
                path, headers={"accept": "text/html,application/xhtml+xml"}
            )
            self.assertEqual(response.status_code, 404, path)
            self.assertIn("text/html", response.headers["content-type"], path)
            self.assertIn("Page not found", response.text, path)
            self.assertIn(path, response.text, path)

    def test_json_404_preserved(self):
        response = self.client.get("/missing-page")
        self.assertEqual(response.status_code, 404)
        self.assertIn("application/json", response.headers["content-type"])
        self.assertEqual(response.json(), {"error": "not found: /missing-page"})
        response = self.client.get("/go/nope")
        self.assertEqual(response.json(), {"error": "unknown shortcut: nope"})
        self.assertEqual(self.client.get("/some/deep/missing").status_code, 404)

    def test_api_404_stays_json(self):
        response = self.client.get("/api/nope", headers={"accept": "text/html"})
        self.assertEqual(response.status_code, 404)
        self.assertIn("application/json", response.headers["content-type"])
        self.assertNotIn("Page not found", response.text)

    def test_offline_page_is_self_contained(self):
        html = (STATIC / "offline.html").read_text()
        self.assertIn("You're offline", html)
        self.assertIn("Retry connection", html)
        self.assertIn("--md-primary", html)
        self.assertIn(".btn.is-busy::after", html)
        self.assertNotIn("<link rel=\"stylesheet\"", html)
        self.assertNotIn("<script src=", html)

    def test_loading_states_and_palette(self):
        root = STATIC.parent
        analytics = (root / "templates" / "analytics.html").read_text()
        self.assertIn('id="anLoading"', analytics)
        self.assertIn('id="detailLoading"', analytics)
        self.assertIn("an-status__loader", analytics)
        self.assertIn("m3-pill--loader", (root / "templates" / "index.html").read_text())
        self.assertIn("m3-skeleton-row", (root / "templates" / "tailscale.html").read_text())
        self.assertIn("m3-btn__loader", (root / "templates" / "login.html").read_text())
        css = (STATIC / "m3.css").read_text()
        for token in ("--md-secondary", "--md-tertiary", "--md-info", "--md-rose"):
            self.assertIn(token, css)
        self.assertIn(".m3-skeleton-row", css)
