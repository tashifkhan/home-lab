import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app import create_app
from app.config import settings
from app.deps.auth import create_token

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"
WEB = ROOT / "web"


class NotFound(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(create_app())

    def test_browser_404_for_unknown_slug(self):
        response = self.client.get(
            "/missing-page", headers={"accept": "text/html,application/xhtml+xml"}
        )
        self.assertEqual(response.status_code, 404)
        self.assertIn("text/html", response.headers["content-type"])
        self.assertIn("<!doctype html>", response.text.lower())

    def test_browser_404_for_shortcut_and_nested_path(self):
        for path in ("/go/nope", "/some/deep/missing"):
            response = self.client.get(
                path, headers={"accept": "text/html,application/xhtml+xml"}
            )
            self.assertEqual(response.status_code, 404, path)
            self.assertIn("text/html", response.headers["content-type"], path)
            self.assertIn("<!doctype html>", response.text.lower(), path)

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

    def test_theme_shape_and_loading_components(self):
        theme = (WEB / "src" / "styles" / "theme.css").read_text()
        for theme_id in ("amber", "blue", "teal", "green", "violet", "rose", "red"):
            self.assertIn(f'html[data-md-theme="{theme_id}"]', theme)
        for shape_id in ("soft", "rounded", "expressive", "sharp"):
            self.assertIn(f'html[data-md-shape="{shape_id}"]', theme)
        styles = (WEB / "src" / "styles.css").read_text()
        self.assertIn(".m3-loader__shape", styles)
        self.assertIn(".m3-linear-progress", styles)
        self.assertIn("m3-picker-dialog", styles)
        self.assertIn("md-nav-frosted", styles)
        self.assertIn("m3-nav-ripple", styles)
        self.assertIn("m3-nav-motion--hop", styles)
        picker = (WEB / "src" / "components" / "app" / "appearance-dialog.tsx").read_text()
        self.assertIn("Color theme", picker)
        self.assertIn("Shape", picker)
        self.assertIn("Corner scale", picker)
        router = (WEB / "src" / "router.tsx").read_text()
        self.assertIn("defaultPendingComponent", router)
        self.assertIn("defaultErrorComponent", router)
        self.assertIn("data-md-amoled", theme)
        self.assertIn("amoled", (WEB / "src" / "lib" / "theme.ts").read_text())
        self.assertIn("arr-md-nav-frosted", (WEB / "src" / "lib" / "theme.ts").read_text())

    def test_dashboard_api_requires_auth(self):
        self.assertEqual(self.client.get("/api/dashboard").status_code, 401)
        self.assertEqual(self.client.get("/api/shortcuts").status_code, 401)
        self.assertEqual(self.client.get("/api/health").status_code, 401)

    def test_dashboard_api_returns_sections(self):
        self.client.cookies.set("access_token", create_token())
        response = self.client.get("/api/dashboard")
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertGreater(body["total"], 0)
        self.assertTrue(body["sections"])
        self.assertIn("services", body["sections"][0])
        self.assertIsInstance(body["pinned_folders"], list)

    def test_login_api(self):
        previous = settings.model_copy(deep=True)
        self.addCleanup(lambda: settings.__dict__.update(previous.__dict__))
        settings.dashboard_password = "test-password"

        response = self.client.post(
            "/api/login", json={"password": "wrong", "next": "/analytics"}
        )
        self.assertEqual(response.status_code, 401)
        self.assertIn("Incorrect password", response.json()["error"])

        response = self.client.post(
            "/api/login", json={"password": "test-password", "next": "/analytics"}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"ok": True, "next": "/analytics"})
        self.assertIn("access_token", response.cookies)

        # Open redirects stay on this site.
        self.client.cookies.clear()
        response = self.client.post(
            "/api/login", json={"password": "test-password", "next": "//evil.test"}
        )
        self.assertEqual(response.json()["next"], "/")

    def test_frontend_page_routes_serve_shell(self):
        response = self.client.get("/login")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/html", response.headers["content-type"])
        self.assertEqual(self.client.get("/", follow_redirects=False).status_code, 303)
        self.client.cookies.set("access_token", create_token())
        for path in ("/", "/analytics", "/tailscale", "/go", "/components"):
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200, path)
            self.assertIn("text/html", response.headers["content-type"], path)


class GoogleLogin(unittest.TestCase):
    def test_disabled(self):
        client = TestClient(create_app())
        self.assertEqual(client.get("/api/login/options").json(), {"google": False})
        self.assertEqual(client.get("/auth/callback").status_code, 404)

    def test_allowlist(self):
        from unittest.mock import AsyncMock, patch

        with patch.multiple(settings, google_client_id="test", google_client_secret="test",
                            google_allowed_email="owner@example.org", jwt_secret="a" * 40,
                            analytics_origin="https://testserver"):
            app = create_app()
            client = TestClient(app, base_url="https://testserver", follow_redirects=False)
            self.assertTrue(client.get("/api/login/options").json()["google"])
            self.assertEqual(client.get("/auth/callback").headers["location"], "/login?sso=failed")
            for email, verified, allowed in [
                ("owner@example.org", False, False),
                ("other@example.org", True, False),
                ("owner@example.org", True, True),
            ]:
                app.state.google.authorize_access_token = AsyncMock(return_value={
                    "id_token": "test", "userinfo": {"email": email, "email_verified": verified},
                })
                response = client.get("/auth/callback")
                self.assertEqual("access_token" in response.cookies, allowed)
