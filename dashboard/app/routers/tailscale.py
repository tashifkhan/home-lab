import asyncio

from fastapi import APIRouter, Cookie, Request
from fastapi.responses import JSONResponse, RedirectResponse

from app.config import settings
from app.deps.auth import verify_token
from app.services.battery import get_batteries
from app.services.tailscale import _DEVICE_CACHE_TTL, get_devices
from app.web import shell_response

router = APIRouter(tags=["tailscale"])


@router.get("/tailscale")
async def tailscale_page(access_token: str | None = Cookie(default=None)):
    if not verify_token(access_token):
        return RedirectResponse("/login?next=/tailscale", status_code=303)
    return shell_response()


@router.get("/api/tailscale/raw")
async def tailscale_raw(
    access_token: str | None = Cookie(default=None),
):
    """Debug: returns the first device's raw fields from the Tailscale API."""
    if not verify_token(access_token):
        return JSONResponse({"error": "unauthorized"}, status_code=401)
    import httpx

    from app.services.tailscale import _API_BASE, _get_token

    token = await _get_token()
    tailnet = settings.tailscale_tailnet
    async with httpx.AsyncClient() as client:
        r = await client.get(
            f"{_API_BASE}/tailnet/{tailnet}/devices",
            headers={"Authorization": f"Bearer {token}"},
            params={"fields": "all"},
        )
        r.raise_for_status()
        devices = r.json().get("devices", [])

    return {
        "first_device_keys": list(devices[0].keys()) if devices else [],
        "first_device": devices[0] if devices else {},
    }


@router.get("/api/tailscale/devices")
async def tailscale_devices_api(
    request: Request,
    access_token: str | None = Cookie(default=None),
):
    if not verify_token(access_token):
        return JSONResponse({"error": "unauthorized"}, status_code=401)

    fresh = request.query_params.get("fresh") in ("1", "true", "yes")
    fresh_battery = fresh or request.query_params.get("battery") in ("1", "true", "yes")

    async def devices_or_error():
        try:
            devices, checked_at = await get_devices(force=fresh)
            return devices, checked_at, None
        except Exception as exc:
            return [], None, str(exc)

    (devices, checked_at, error), batteries = await asyncio.gather(
        devices_or_error(), get_batteries(force=fresh_battery)
    )
    if error:
        return JSONResponse(
            {
                "error": error,
                "tailnet": settings.tailscale_tailnet,
                "devices": [],
                "batteries": batteries,
                "checked_at": None,
                "online_count": 0,
                "total": 0,
                "cached_for": _DEVICE_CACHE_TTL,
            },
            status_code=502,
            headers={"Cache-Control": "no-store"},
        )
    online_count = sum(1 for d in devices if d["online"])
    return JSONResponse(
        {
            "devices": devices,
            "batteries": batteries,
            "checked_at": checked_at,
            "online_count": online_count,
            "total": len(devices),
            "cached_for": _DEVICE_CACHE_TTL,
            "tailnet": settings.tailscale_tailnet,
        },
        headers={"Cache-Control": "no-store", "X-Refresh-After": str(_DEVICE_CACHE_TTL)},
    )
