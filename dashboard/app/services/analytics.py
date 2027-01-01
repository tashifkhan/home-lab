import asyncio
import json
import logging
import time
from collections import defaultdict, deque
from pathlib import Path

import asyncssh
import httpx
import psutil

from agents.monitor import snapshot
from app.config import settings
from app.services.history import record
from app.services.tailscale import get_devices

log = logging.getLogger(__name__)
LOCAL = "Dashboard container" if Path("/.dockerenv").exists() else "Dashboard host"
SAMPLE_ERRORS = (
    OSError,
    asyncssh.Error,
    psutil.Error,
    ValueError,
    KeyError,
    TypeError,
    IndexError,
)
locks = defaultdict(asyncio.Lock)
latest = {}
history = defaultdict(lambda: deque(maxlen=180))


def machines():
    return {
        **({LOCAL: None} if settings.analytics_local else {}),
        **settings.analytics_hosts,
    }


def unlock_signal_key(path, password):
    raw = path.read_bytes()
    # AsyncSSH also accepts a passphrase for a plain key. Refuse plain keys.
    if not raw.startswith(b"-----BEGIN ENCRYPTED PRIVATE KEY-----"):
        raise ValueError("Expected encrypted PKCS8 key")
    return asyncssh.import_private_key(raw, password)


async def remote(machine, payload, password=None):
    directory = Path(settings.analytics_ssh_dir)
    data = json.dumps(payload) + "\n"
    user = machine.user
    key = str(directory / "id_ed25519")
    if password is not None and machine.signal_key:
        if not machine.control or payload.get("op") != "stop" or not password:
            return {"sent": False}
        user = "arrsignal"
        try:
            key = await asyncio.to_thread(
                unlock_signal_key, directory / machine.signal_key, password
            )
        except ValueError:
            return {"sent": False}
    elif password is not None:
        data += password + "\n"
    async with asyncio.timeout(25 if password else 8):
        async with asyncssh.connect(
            machine.host,
            username=user,
            port=machine.port,
            config=None,
            agent_path=None,
            client_keys=[key],
            known_hosts=str(directory / "known_hosts"),
            preferred_auth="publickey",
        ) as ssh:
            result = await ssh.run("analytics", input=data, check=True)
            return json.loads(result.stdout)


def usage(now, before):
    delta = {
        k: v - before[k] for k, v in now.items() if k not in ("guest", "guest_nice")
    }
    total = sum(delta.values())
    busy = total - delta["idle"] - delta.get("iowait", 0)
    return round(max(0, min(100, busy * 100 / total)), 1) if total > 0 else None


def derive(data, prev):
    dt = data["at"] - prev["at"] if prev else 0
    if not 0 < dt < 30 or data["boot"] != prev["boot"]:
        prev = {}
    old = {
        (p["pid"], p["create_time"]): p["seconds"] for p in prev.get("processes", [])
    }
    for p in data["processes"]:
        last = old.get((p["pid"], p["create_time"]))
        p["cpu"] = (
            round(max(0, p["seconds"] - last) * 100 / dt, 1)
            if last is not None and p["seconds"] is not None
            else None
        )
        p["age"] = int(data["at"] - p["create_time"]) if p["create_time"] else None
    cores = [usage(a, b) for a, b in zip(data["times"], prev.get("times", []))]
    data["cores"] = cores
    valid = [v for v in cores if v is not None]
    mem = data["memory"]
    point = {
        "at": data["at"],
        "cpu": round(sum(valid) / len(valid), 1) if valid else None,
        "ram": mem["percent"],
    }
    battery = data.get("battery")
    percent = battery.get("percent") if isinstance(battery, dict) else None
    if isinstance(percent, (int, float)) and not isinstance(percent, bool):
        point["battery"] = max(0.0, min(100.0, percent))
    for key in ("read_bytes", "write_bytes"):
        if key in prev.get("io", {}) and key in data["io"]:
            point[key] = max(0, data["io"][key] - prev["io"][key]) / dt
    interfaces = {n["name"]: n for n in prev.get("networks", [])}
    for key in ("bytes_recv", "bytes_sent"):
        rates = []
        for n in data["networks"]:
            if n["name"] in interfaces:
                n[key + "_rate"] = max(0, n[key] - interfaces[n["name"]][key]) / dt
                if n["name"] in data["uplinks"]:
                    rates.append(n[key + "_rate"])
        if rates:
            point[key] = sum(rates)
    old_stats = prev.get("accounting", {})
    stats = data["accounting"]
    elapsed = stats.get("at", 0) - old_stats.get("at", 0)
    containers = {c["id"]: c for c in old_stats.get("containers", [])}
    for c in stats.get("containers", []):
        last = containers.get(c["id"], {})
        if 0 < elapsed < 60 and "cpu_ns" in last and "cpu_ns" in c:
            c["cpu"] = round(max(0, c["cpu_ns"] - last["cpu_ns"]) / elapsed / 1e7, 1)
        elif elapsed == 0:
            c["cpu"] = last.get("cpu")
    return point


async def read(name, machine):
    async with locks[name]:
        stamp, previous = latest.get(name, (0, {}))
        if time.monotonic() - stamp < 4 and previous:
            return previous
        data = (
            await remote(machine, {"op": "snapshot"})
            if machine
            else await asyncio.to_thread(snapshot)
        )
        data["uplinks"] = settings.analytics_interfaces.get(
            name,
            [
                n["name"]
                for n in data["networks"]
                if n["name"].startswith(("eth", "en", "wl"))
            ],
        )
        point = derive(data, previous)
        if previous and (
            data["boot"] != previous["boot"] or not 0 < data["at"] - previous["at"] < 30
        ):
            history[name].clear()
        elif previous:
            try:
                await asyncio.to_thread(record, name, data, previous)
                data["storage_error"] = False
            except Exception:
                log.exception("Cannot save analytics history")
                data["storage_error"] = True
        history[name].append(point)
        latest[name] = time.monotonic(), data
        return data


async def sampler():
    async def loop(name, machine):
        while True:
            started = time.monotonic()
            try:
                await read(name, machine)
            except SAMPLE_ERRORS as exc:
                log.warning("Cannot sample %s (%s)", name, type(exc).__name__)
            await asyncio.sleep(max(1, 10 - (time.monotonic() - started)))

    await asyncio.gather(*(loop(*pair) for pair in machines().items()))


async def inventory():
    if not settings.tailscale_client_id:
        return [], "Tailscale inventory is not configured."
    try:
        devices, _ = await asyncio.wait_for(get_devices(), 4)
        return devices, None
    except (httpx.HTTPError, TimeoutError, ValueError, KeyError, RuntimeError):
        return [], "Could not refresh Tailscale devices."


async def report(selected):
    hosts = machines()

    async def collect(name, machine):
        item = {
            "name": name,
            "address": machine.host if machine else "Local",
            "monitored": True,
        }
        try:
            stamp, data = latest.get(name, (0, None))
            if data is None or time.monotonic() - stamp > 14:
                data = await read(name, machine)
            # The live point stores battery percent for sparklines; the fleet
            # item needs the full battery object from the snapshot.
            item.update(history[name][-1])
            item.update(
                online=True,
                battery=data.get("battery"),
                system=data.get("system"),
                cores=len(data.get("times") or []),
            )
            return item, data
        except SAMPLE_ERRORS as error:
            log.warning("Metrics unavailable for %s (%s)", name, type(error).__name__)
            return dict(item, online=False), None

    (devices, warning), results = await asyncio.gather(
        inventory(), asyncio.gather(*(collect(*pair) for pair in hosts.items()))
    )
    fleet = [item for item, _ in results]
    addresses = {item["address"] for item in fleet}
    fleet.extend(
        {
            "name": d["display_name"],
            "address": d["tailscale_ip"],
            "monitored": False,
            "online": d["online"],
            "os": d["os"],
            "last": d["last_seen"],
        }
        for d in devices
        if d["tailscale_ip"] not in addresses
    )
    if selected not in hosts:
        selected = next(
            (i["name"] for i, data in results if data), next(iter(hosts), None)
        )
    data = next((data for i, data in results if i["name"] == selected), None)
    machine = hosts.get(selected)
    return {
        "fleet": fleet,
        "warning": warning,
        "selected": selected,
        "data": data,
        "history": list(history[selected]) if data else [],
        "control": bool(
            data
            and machine
            and machine.control
            and settings.analytics_origin.startswith("https://")
        ),
    }
