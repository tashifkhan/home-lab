import asyncio
import logging
import time
from collections import defaultdict, deque
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field, SecretStr, ValidationError

from app.config import Settings, settings
from app.deps.auth import verify_token
from app.services.analytics import SAMPLE_ERRORS, latest, machines, remote, report
from app.services.history import query

router = APIRouter()
templates = Jinja2Templates(directory="templates")
headers = {"Cache-Control": "no-store", "X-Frame-Options": "DENY"}
attempts = defaultdict(deque)
log = logging.getLogger(__name__)


def authorize(request):
    if not verify_token(request.cookies.get("access_token")):
        raise HTTPException(401)
    if (
        settings.dashboard_password
        in (Settings.model_fields["dashboard_password"].default, "your-password-here")
        or settings.jwt_secret
        in (
            Settings.model_fields["jwt_secret"].default,
            "generate-a-long-random-string-here",
        )
        or len(settings.jwt_secret) < 32
    ):
        raise HTTPException(
            403, "Set a private dashboard password and a JWT secret of 32+ characters."
        )


@router.get("/analytics")
async def page(request: Request):
    if not verify_token(request.cookies.get("access_token")):
        return RedirectResponse("/login?next=/analytics", status_code=303)
    return templates.TemplateResponse(request, "analytics.html", {}, headers=headers)


@router.get("/api/analytics")
async def metrics(request: Request, machine: str = ""):
    authorize(request)
    return JSONResponse(await report(machine), headers=headers)


class Stop(BaseModel):
    machine: str
    pid: int = Field(gt=1, strict=True)
    started: float = Field(gt=0, allow_inf_nan=False)
    signal: Literal["TERM", "KILL"]
    password: SecretStr


@router.post("/api/analytics/stop")
async def stop(request: Request):
    authorize(request)
    if (
        not settings.analytics_origin.startswith("https://")
        or request.headers.get("origin") != settings.analytics_origin
        or request.headers.get("content-type") != "application/json"
    ):
        raise HTTPException(403)
    # Parse here so validation errors never echo the request body.
    try:
        action = Stop.model_validate_json(await request.body())
    except ValidationError:
        raise HTTPException(400, "Invalid action.") from None
    machine = settings.analytics_hosts.get(action.machine)
    if not machine or not machine.control:
        raise HTTPException(403)
    password = action.password.get_secret_value()
    if (
        not password
        or len(password.encode()) > 1024
        or any(c in password for c in "\r\n\0")
    ):
        raise HTTPException(400, "Invalid password format.")
    now = time.monotonic()
    stamp, data = latest.get(action.machine, (0, {}))
    if now - stamp > 30 or not any(
        p["pid"] == action.pid and p["create_time"] == action.started and p["allowed"]
        for p in data.get("processes", [])
    ):
        raise HTTPException(
            409, "Process changed or sample expired. Refresh and try again."
        )
    window = attempts[action.machine]
    while window and now - window[0] > 60:
        window.popleft()
    if len(window) >= 5:
        raise HTTPException(429, "Too many attempts. Wait a minute.")
    window.append(now)
    payload = action.model_dump(exclude={"password", "machine"}) | {"op": "stop"}
    try:
        result = await remote(machine, payload, password)
    except SAMPLE_ERRORS:
        raise HTTPException(
            502, "No confirmation from the machine. Check the process list."
        ) from None
    sent = result.get("sent") is True
    log.warning(
        "Machine %s PID %d SIG%s sent=%s",
        action.machine,
        action.pid,
        action.signal,
        sent,
    )
    if not sent:
        raise HTTPException(403, "Sudo denied the request or the process changed.")
    latest.pop(action.machine, None)
    return JSONResponse({"sent": True}, headers=headers)


@router.get("/api/analytics/history")
async def history(
    request: Request,
    machine: str,
    period: Literal["1h", "24h", "7d"] = "1h",
    kind: Literal["host", "interface", "project", "container", "proxy"] = "host",
    name: str = "",
):
    authorize(request)
    if machine not in machines():
        raise HTTPException(404)
    return JSONResponse(
        await asyncio.to_thread(query, machine, period, kind, name), headers=headers
    )
