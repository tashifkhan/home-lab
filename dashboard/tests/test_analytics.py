import io
import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from agents.accounting import gateway_counts, scan
from agents.monitor import linux_drain, mac_battery, authorize, battery_temperatures, ps, send
from app import create_app
from app.config import Machine, settings
from app.deps.auth import create_token
from app.routers.analytics import attempts
from app.services.analytics import derive, latest
from app.services.history import query, record


def sample(t, n):
    return {
        "at": t,
        "boot": 1,
        "processes": [],
        "times": [{"user": n, "idle": n}],
        "memory": {"percent": 42},
        "io": {"read_bytes": n, "write_bytes": 3 * n},
        "uplinks": ["eth0"],
        "networks": [
            {"name": k, "bytes_recv": n, "bytes_sent": 2 * n}
            for k in ("eth0", "docker0")
        ],
        "battery": {"percent": 80.0, "secsleft": 3600, "power_plugged": False},
        "accounting": {
            "at": t,
            "containers": [
                {
                    "id": "abc",
                    "name": "web",
                    "project": "media",
                    "rx_bytes": n,
                    "tx_bytes": n,
                    "read": n,
                    "write": n,
                    "cpu_ns": n * 100000000,
                }
            ],
            "logs": {
                "proxy.log": {
                    "project": "media",
                    "requests": n,
                    "success": n - 1,
                    "failures": 1,
                }
            },
        },
    }


class Counters(unittest.TestCase):
    def test_power(self):
        with tempfile.TemporaryDirectory() as tmp:
            bat = Path(tmp) / "BAT1"
            bat.mkdir()
            (bat / "status").write_text("Discharging")
            self.assertIsNone(linux_drain(Path(tmp)))
            (bat / "current_now").write_text("1250000")
            (bat / "voltage_now").write_text("12000000")
            self.assertEqual(linux_drain(Path(tmp)), 15)
            (bat / "status").write_text("Full")
            self.assertEqual(linux_drain(Path(tmp)), 0)
        props = {"InstantAmperage": 2**64 - 1250, "Voltage": 12000}
        with patch("subprocess.check_output"), patch("plistlib.loads", return_value=[props]):
            self.assertEqual(mac_battery()["watts"], 15)

    def test_accounting(self):
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.object(settings, "analytics_db", tmp + "/test.db"),
        ):
            a, b, c = sample(100, 5), sample(110, 15), sample(120, 18)
            self.assertEqual(derive(b, a)["bytes_recv"], 1)
            self.assertEqual(derive(b, a)["battery"], 80.0)
            self.assertEqual(b["accounting"]["containers"][0]["cpu"], 10)
            b["battery"]["watts"] = 8
            c["battery"]["watts"] = 0
            record("lab", b, a)
            record("lab", c, b)
            record("lab", sample(130, 1), c)

            def total(kind, name, key):
                return sum(p[key] for p in query("lab", "1h", kind, name)["series"])

            self.assertEqual(total("host", "", "cpu"), 50)
            self.assertEqual(total("host", "", "watts"), 4)
            self.assertEqual(query("lab", "1h", "host", "")["series"][0]["battery"], 80.0)
            self.assertEqual(total("host", "", "rx"), 13)
            self.assertEqual(total("host", "", "tx"), 26)
            self.assertEqual(total("project", "media", "requests"), 13)
            self.assertEqual(total("container", "web", "rx"), 13)
            self.assertEqual(total("proxy", "proxy.log", "requests"), 13)
            self.assertEqual(total("interface", "docker0", "tx"), 26)
            self.assertFalse(query("other", "7d", "host", "")["series"])
            self.assertIsNone(derive(sample(180, 20), b)["cpu"])

    def test_proxy_source(self):
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.object(settings, "analytics_db", tmp + "/test.db"),
            patch.object(settings, "analytics_proxy_source", {"home": "proxy"}),
        ):
            before, after = sample(100, 1), sample(110, 3)
            derive(after, before)
            record("home", after, before)
            record("proxy", sample(110, 8), before)
            for kind in ("host", "project"):
                data = query("home", "1h", kind, "media")["series"][0]
                self.assertEqual(data["rx"], 2)
                self.assertEqual(data["requests"], 7)

    def test_split_proxy(self):
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.object(settings, "analytics_db", tmp + "/test.db"),
            patch.object(
                settings,
                "analytics_proxy_source",
                {"home": "proxy", "clinic": "proxy", "empty": "proxy"},
            ),
            patch.object(
                settings,
                "analytics_proxy_projects",
                {"home": ["media"], "clinic": ["api", "expo"], "empty": []},
            ),
        ):
            before, after = sample(100, 1), sample(110, 8)
            for data, count in ((before, 1), (after, 4)):
                data["accounting"]["logs"]["clinic.log"] = {
                    "project": "api",
                    "requests": count,
                }
            record("proxy", after, before)
            for host, count in (("home", 7), ("clinic", 3), ("proxy", 10)):
                report = query(host, "1h", "host", "")
                self.assertEqual(report["series"][0]["requests"], count)
                self.assertEqual(
                    sum(
                        row["requests"] or 0
                        for row in report["breakdown"]
                        if row["kind"] == "proxy"
                    ),
                    count,
                )
            self.assertFalse(query("home", "1h", "proxy", "clinic.log")["series"])
            self.assertFalse(query("clinic", "1h", "project", "media")["series"])
            self.assertFalse(query("empty", "1h", "host", "")["series"])

    def test_log_tail(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "proxy.log"
            p.write_text("ignore existing content\n")
            start = scan(p, None)
            with p.open("a") as f:
                f.write(
                    '[27/Dec/2026:20:00:00 +0000] - 200 200 - GET https site "/private" [Client 127.0.0.1]\n'
                )
                f.write('client - - [time] "POST / HTTP/1.1" 403 50\npartial')
            state = scan(p, start)
            self.assertEqual(state["requests"], 2)
            self.assertEqual(state["errors"], 1)
            self.assertNotIn("private", str(state))
            self.assertEqual(scan(p, state), state)
            p.rename(p.with_suffix(".old"))
            p.write_text('client - - [time] "GET / HTTP/1.1" 502 12\n')
            self.assertEqual(scan(p, state)["failures"], 1)

    def test_gateway_logs(self):
        end = 1_798_392_000

        def frame(payload, stream=1):
            data = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
            return bytes([stream, 0, 0, 0]) + len(data).to_bytes(4, "big") + data

        def stamped(offset, payload):
            prefix = time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(end + offset))
            return prefix.encode() + b".000000000Z " + json.dumps(payload).encode()

        frames = b"".join(
            [
                frame(stamped(-5, {"method": "GET", "path": "/a", "status": 200})),
                frame(stamped(-4, {"method": "POST", "path": "/b", "status": 404})),
                frame(stamped(-3, {"method": "GET", "path": "/c", "status": 503})),
                frame(stamped(-2, {"method": "GET", "path": "/d", "status": 302})),
                frame(stamped(0, {"method": "GET", "path": "/late", "status": 500})),
                frame(stamped(-1, {"hello": "world"})),
                frame(stamped(-1, {"method": "GET", "path": "/bad", "status": "200"})),
            ]
        )

        class Response:
            status = 200

            def __init__(self, data):
                self.stream = io.BytesIO(data)

            def read(self, size):
                return self.stream.read(size)

        class Engine:
            path = ""

            def __init__(self, host):
                pass

            def request(self, method, path):
                type(self).path = path

            def getresponse(self):
                return Response(frames)

            def close(self):
                pass

        with patch("agents.accounting.Engine", Engine):
            state = gateway_counts("gateway", "relayroom", None, end)
            self.assertEqual(state["requests"], 4)
            self.assertEqual(state["success"], 1)
            self.assertEqual(state["redirects"], 1)
            self.assertEqual(state["errors"], 1)
            self.assertEqual(state["failures"], 1)
            self.assertEqual(state["unknown"], 1)
            self.assertEqual(state["project"], "relayroom")
            self.assertEqual(state["until"], end)
            self.assertIn(f"since={end - 301}", Engine.path)
            self.assertIn(f"until={end + 1}", Engine.path)
            Engine.path = ""
            again = gateway_counts("gateway", "relayroom", state, end)
            self.assertEqual(again, state)
            self.assertEqual(Engine.path, "")

    def test_battery_sensors(self):
        rows = battery_temperatures(
            {"temperature": 31.25, "virtual_temperature": 39.29}
        )
        self.assertEqual([r["sensor"] for r in rows], ["battery", "battery-gauge"])
        self.assertEqual(rows[0]["current"], 31.25)
        self.assertIsNone(rows[0]["high"])
        self.assertEqual(battery_temperatures({"percent": 50}), [])

    @unittest.skipIf(os.geteuid() == 0, "Root processes are protected")
    def test_disposable_process(self):
        with subprocess.Popen([sys.executable, "-c", "import time;time.sleep(8)"]) as p:
            try:
                created = ps.Process(p.pid).create_time()
                self.assertFalse(send(p.pid, created - 1, "TERM"))
                self.assertFalse(send(p.pid, created, "STOP"))
                self.assertTrue(send(p.pid, created, "TERM"))
                self.assertEqual(p.wait(timeout=3), -15)
            finally:
                if p.poll() is None:
                    p.terminate()

    def test_nopasswd_blocked(self):
        with (
            patch("agents.monitor.sys.stdin") as stdin,
            patch("agents.monitor.subprocess.run") as run,
        ):
            stdin.buffer.readline.return_value = b"dummy\n"
            run.return_value = subprocess.CompletedProcess([], 0, stderr=b"")
            self.assertFalse(authorize({}))
            run.assert_called_once()


class Routes(unittest.TestCase):
    def setUp(self):
        previous = settings.model_copy(deep=True)
        self.addCleanup(lambda: settings.__dict__.update(previous.__dict__))
        self.addCleanup(latest.clear)
        attempts.clear()
        settings.jwt_secret = "test" * 10
        settings.dashboard_password = "private-test"
        settings.analytics_hosts = {
            "lab": Machine(host="example.invalid", user="test", control=True)
        }
        settings.analytics_origin = "https://lab.test"
        self.client = TestClient(create_app(), base_url=settings.analytics_origin)
        self.client.headers.update({"Origin": settings.analytics_origin})
        self.payload = {
            "machine": "lab",
            "pid": 99,
            "started": 10,
            "signal": "TERM",
            "password": "fake-password",
        }
        latest["lab"] = (
            time.monotonic(),
            {"processes": [{"pid": 99, "create_time": 10, "allowed": True}]},
        )

    def test_login_throttle(self):
        from app.routers.auth import _failed_logins

        self.addCleanup(_failed_logins.clear)
        for _ in range(8):
            self.assertEqual(
                self.client.post("/login", data={"password": "invalid"}).status_code,
                401,
            )
        self.assertEqual(
            self.client.post("/login", data={"password": "invalid"}).status_code, 429
        )

    def test_session(self):
        self.assertEqual(
            self.client.get("/analytics", follow_redirects=False).status_code, 303
        )
        self.assertEqual(self.client.get("/api/analytics").status_code, 401)
        self.assertEqual(
            self.client.post("/api/analytics/stop", json=self.payload).status_code, 401
        )
        self.client.cookies.set("access_token", create_token())
        self.assertIn("text/html", self.client.get("/analytics").headers["content-type"])
        settings.dashboard_password = "changeme"
        self.assertEqual(self.client.get("/api/analytics").status_code, 403)

    @patch("app.routers.analytics.remote", new_callable=AsyncMock)
    def test_action(self, remote):
        self.client.cookies.set("access_token", create_token())

        def post(**kw):
            return self.client.post("/api/analytics/stop", json=self.payload | kw)

        for invalid in [
            {"pid": 1},
            {"signal": "CONT"},
            {"password": "a\nb"},
            {"pid": 100},
            {"started": 11},
            {"machine": "other"},
        ]:
            response = post(**invalid)
            self.assertIn(response.status_code, (400, 403, 409))
            self.assertNotIn("fake-password", response.text)
        self.client.headers["Origin"] = "https://other.test"
        self.assertEqual(post().status_code, 403)
        self.client.headers["Origin"] = settings.analytics_origin
        remote.assert_not_called()
        remote.return_value = {"sent": True}
        self.assertEqual(post().status_code, 200)
        self.assertEqual(post().status_code, 409)
        self.assertEqual(remote.await_count, 1)


class SSH(unittest.IsolatedAsyncioTestCase):
    async def test_pinned_connection(self):
        import asyncssh

        from app.services.analytics import remote

        server_key = asyncssh.generate_private_key("ssh-ed25519")
        client_key = asyncssh.generate_private_key("ssh-ed25519")

        class Server(asyncssh.SSHServer):
            def public_key_auth_supported(self):
                return True

            def validate_public_key(self, username, key):
                return username == "monitor" and key == client_key.convert_to_public()

        async def respond(proc):
            line = await proc.stdin.readline()
            if proc.command == "analytics" and line.strip() == '{"op": "snapshot"}':
                proc.stdout.write('{"at": 123}')
                proc.exit(0)
            else:
                proc.exit(1)

        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.object(settings, "analytics_ssh_dir", tmp),
        ):
            client_key.write_private_key(Path(tmp) / "id_ed25519")
            async with asyncssh.listen(
                "127.0.0.1",
                0,
                server_factory=Server,
                server_host_keys=[server_key],
                process_factory=respond,
            ) as server:
                host = Machine(host="127.0.0.1", port=server.get_port(), user="monitor")
                known = Path(tmp) / "known_hosts"
                known.write_bytes(
                    f"[127.0.0.1]:{host.port} ".encode()
                    + server_key.export_public_key()
                )
                self.assertEqual(await remote(host, {"op": "snapshot"}), {"at": 123})
                known.write_bytes(
                    f"[127.0.0.1]:{host.port} ".encode()
                    + client_key.export_public_key()
                )
                with self.assertRaises(asyncssh.HostKeyNotVerifiable):
                    await remote(host, {"op": "snapshot"})

    async def test_encrypted_signal_key(self):
        import asyncssh

        from app.services.analytics import remote, unlock_signal_key

        server_key = asyncssh.generate_private_key("ssh-ed25519")
        monitor_key = asyncssh.generate_private_key("ssh-ed25519")
        signal_key = asyncssh.generate_private_key("ssh-ed25519")

        class Server(asyncssh.SSHServer):
            def public_key_auth_supported(self):
                return True

            def validate_public_key(self, username, key):
                if username == "monitor":
                    return key == monitor_key.convert_to_public()
                if username == "arrsignal":
                    return key == signal_key.convert_to_public()
                return False

        async def respond(proc):
            line = await proc.stdin.readline()
            if proc.command == "analytics" and '"op": "snapshot"' in line:
                proc.stdout.write('{"at": 123}')
                proc.exit(0)
            elif '"op": "stop"' in line:
                proc.stdout.write('{"sent": true}')
                proc.exit(0)
            else:
                proc.exit(1)

        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.object(settings, "analytics_ssh_dir", tmp),
        ):
            monitor_key.write_private_key(Path(tmp) / "id_ed25519")
            encrypted = signal_key.export_private_key(
                "pkcs8-pem", passphrase="secret-pass", rounds=1000
            )
            self.assertTrue(
                encrypted.startswith(b"-----BEGIN ENCRYPTED PRIVATE KEY-----")
            )
            (Path(tmp) / "signal").write_bytes(encrypted)
            with self.assertRaises(ValueError):
                unlock_signal_key(Path(tmp) / "signal", "wrong-pass")
            plain = Path(tmp) / "plain"
            plain.write_bytes(signal_key.export_private_key("pkcs8-pem"))
            with self.assertRaises(ValueError):
                unlock_signal_key(plain, "secret-pass")
            async with asyncssh.listen(
                "127.0.0.1",
                0,
                server_factory=Server,
                server_host_keys=[server_key],
                process_factory=respond,
            ) as server:
                host = Machine(
                    host="127.0.0.1",
                    port=server.get_port(),
                    user="monitor",
                    control=True,
                    signal_key="signal",
                )
                (Path(tmp) / "known_hosts").write_bytes(
                    f"[127.0.0.1]:{host.port} ".encode()
                    + server_key.export_public_key()
                )
                self.assertEqual(await remote(host, {"op": "snapshot"}), {"at": 123})
                stop = {"op": "stop", "pid": 9, "started": 1.5, "signal": "TERM"}
                self.assertEqual(await remote(host, stop, "wrong-pass"), {"sent": False})
                self.assertEqual(
                    await remote(host, stop, "secret-pass"), {"sent": True}
                )
                read_only = Machine(
                    host="127.0.0.1",
                    port=server.get_port(),
                    user="monitor",
                    control=False,
                    signal_key="signal",
                )
                self.assertEqual(
                    await remote(read_only, stop, "secret-pass"), {"sent": False}
                )

    async def test_battery_in_fleet(self):
        from app.services import analytics as svc

        self.addCleanup(svc.latest.clear)
        self.addCleanup(svc.history.clear)
        svc.latest.clear()
        svc.history.clear()
        machine = Machine(host="example.invalid", user="monitor")
        svc.latest["mac"] = (
            time.monotonic(),
            {
                "at": 10,
                "battery": {"percent": 62.5, "charging": True},
                "system": "TestOS arm64",
                "times": [{}, {}, {}, {}],
            },
        )
        svc.history["mac"].append({"at": 10, "cpu": 12, "ram": 40, "battery": 62.5})
        with (
            patch.object(settings, "analytics_local", False),
            patch.object(settings, "analytics_hosts", {"mac": machine}),
            patch.object(svc, "inventory", AsyncMock(return_value=([], None))),
        ):
            result = await svc.report("mac")
        self.assertTrue(result["control"] is False)
        self.assertEqual(result["fleet"][0]["battery"]["percent"], 62.5)
        self.assertEqual(result["fleet"][0]["system"], "TestOS arm64")
        self.assertEqual(result["fleet"][0]["cores"], 4)
        self.assertEqual(result["fleet"][0]["cpu"], 12)
