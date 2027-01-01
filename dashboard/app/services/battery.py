"""Battery levels for the Network page, keyed by Tailscale IPv4.

Use recent monitor samples when the dashboard runs away from home. Other machines run agents/battery_agent.py,
which serves GET /battery on their Tailscale IP.
"""

import asyncio
import os
import time
from pathlib import Path

import httpx

from app.services.analytics import latest, machines

_SUPPLY = Path("/sys/class/power_supply")
_AGENT_PORT = 8399

# This container's host, read from sysfs.
_LOCAL_IP = os.environ.get("HOME_SERVER_TS_IP", "")

# Machines running the battery agent, comma-separated Tailscale IPs.
_AGENT_IPS = [
    ip.strip()
    for ip in os.environ.get(
        "BATTERY_AGENT_IPS", os.environ.get("MAC_AIR_TS_IP", "")
    ).split(",")
    if ip.strip()
]


def _read_local() -> dict | None:
    try:
        batteries = sorted(_SUPPLY.glob("BAT*"))
    except OSError:
        return None
    for bat in batteries:
        try:
            percent = int((bat / "capacity").read_text().strip())
            status = (bat / "status").read_text().strip()
        except (OSError, ValueError):
            continue
        return {
            "percent": percent,
            "status": status.lower(),
            "charging": status in ("Charging", "Full"),
        }
    return None


async def _read_agent(client: httpx.AsyncClient, ip: str) -> dict | None:
    try:
        r = await client.get(f"http://{ip}:{_AGENT_PORT}/battery")
        data = r.json() if r.status_code == 200 else None
    except Exception:
        return None
    if not isinstance(data, dict) or not isinstance(data.get("percent"), int):
        return None
    return {
        "percent": data["percent"],
        "status": str(data.get("status", "")),
        "charging": bool(data.get("charging")),
    }


# Agent results are cached so an offline machine (connect timeout) doesn't
# delay every page load. Stale results are served while a refresh runs.
_AGENT_TTL = 30.0
_agent_cache: dict[str, dict] = {}
_agent_cache_at = 0.0
_refresh: asyncio.Task | None = None


async def _refresh_agents() -> None:
    global _agent_cache, _agent_cache_at
    async with httpx.AsyncClient(timeout=httpx.Timeout(2.0, connect=1.5)) as client:
        results = await asyncio.gather(*[_read_agent(client, ip) for ip in _AGENT_IPS])
    _agent_cache = {ip: b for ip, b in zip(_AGENT_IPS, results) if b}
    _agent_cache_at = time.monotonic()


async def get_batteries(force: bool = False) -> dict[str, dict]:
    """Map Tailscale IP -> {"percent", "status", "charging"} for every reachable battery.

    `force` waits for a new read from every agent instead of serving the cache.
    The Network page asks for that on load and on manual refresh, so the
    numbers it shows are never up to _AGENT_TTL old.
    """
    global _refresh
    out: dict[str, dict] = {}
    local = _read_local()
    if local and _LOCAL_IP:
        out[_LOCAL_IP] = local
    for name, machine in machines().items():
        stamp, snapshot = latest.get(name, (0, {}))
        battery = snapshot.get("battery")
        if not machine or not battery or time.monotonic() - stamp > 30:
            continue
        if battery.get("percent") is None:
            continue
        plugged = battery.get("power_plugged")
        out[machine.host] = {
            "percent": round(battery["percent"]),
            "charging": bool(battery.get("charging", plugged)),
            "status": "plugged in" if plugged else "discharging",
        }
    if not _AGENT_IPS:
        return out
    stale = time.monotonic() - _agent_cache_at > _AGENT_TTL
    if (force or stale) and (_refresh is None or _refresh.done()):
        _refresh = asyncio.create_task(_refresh_agents())
    if force or _agent_cache_at == 0.0:
        # A forced read, or the first request after start: wait for the answer.
        # An in-flight read started moments ago is fresh enough to share.
        await asyncio.shield(_refresh)
    out.update(_agent_cache)
    return out
