from pathlib import Path
from fastapi import APIRouter, Cookie
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse

from app.data.services import SERVICES, get_pinned_folders, get_sections
from app.deps.auth import verify_token
from app.web import shell_response

router = APIRouter(tags=["dashboard"])
STATIC_DIR = Path(__file__).resolve().parent.parent.parent / "static"


def _guard(access_token: str | None, next_path: str):
    if not verify_token(access_token):
        return RedirectResponse(f"/login?next={next_path}", status_code=303)
    return None


@router.get("/")
async def index(access_token: str | None = Cookie(default=None)):
    blocked = _guard(access_token, "/")
    if blocked:
        return blocked
    return shell_response()


@router.get("/components")
async def components_page(access_token: str | None = Cookie(default=None)):
    blocked = _guard(access_token, "/components")
    if blocked:
        return blocked
    return shell_response()


@router.get("/api/dashboard")
async def dashboard_api(access_token: str | None = Cookie(default=None)):
    if not verify_token(access_token):
        return JSONResponse({"error": "unauthorized"}, status_code=401)
    return JSONResponse(
        {
            "sections": get_sections(),
            "pinned_folders": get_pinned_folders(),
            "total": len(SERVICES),
        },
        headers={"Cache-Control": "no-store"},
    )


@router.api_route("/manifest.webmanifest", methods=["GET", "HEAD"], include_in_schema=False)
@router.api_route("/manifest.json", methods=["GET", "HEAD"], include_in_schema=False)
async def manifest():
    return FileResponse(
        STATIC_DIR / "manifest.webmanifest",
        media_type="application/manifest+json",
        headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
    )


@router.api_route("/sw.js", methods=["GET", "HEAD"], include_in_schema=False)
async def service_worker():
    return FileResponse(
        STATIC_DIR / "sw.js",
        media_type="application/javascript; charset=utf-8",
        headers={
            "Service-Worker-Allowed": "/",
            "Cache-Control": "no-cache, no-store, must-revalidate",
        },
    )


@router.api_route("/favicon.ico", methods=["GET", "HEAD"], include_in_schema=False)
@router.api_route("/favicon.png", methods=["GET", "HEAD"], include_in_schema=False)
async def favicon():
    return FileResponse(
        STATIC_DIR / "favicon.png",
        media_type="image/png",
        headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
    )
