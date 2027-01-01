import time
from collections import deque

from fastapi import APIRouter, Cookie, FastAPI, Form, HTTPException, Request
from fastapi.responses import JSONResponse, RedirectResponse
from pydantic import BaseModel

from app.config import settings
from app.deps.auth import check_password, create_token, verify_token
from app.web import shell_response

router = APIRouter(tags=["auth"])

_failed_logins = deque()
_COOKIE = "access_token"
_COOKIE_MAX_AGE = 30 * 24 * 3600  # 30 days in seconds


def _safe_next(target: str | None) -> str:
    """Only allow same-site paths, so ?next= can't bounce off to another host."""
    if not target or not target.startswith("/") or target.startswith("//") or "\\" in target or any(ord(c) < 32 for c in target):
        return "/"
    return target


def _attempt(password: str) -> tuple[int, str] | None:
    """Return (status, message) when a password attempt is refused."""
    # One shared login behind a reverse proxy. Never trust forwarded IPs here.
    now = time.monotonic()
    while _failed_logins and now - _failed_logins[0] >= 60:
        _failed_logins.popleft()
    if len(_failed_logins) >= 8:
        return 429, "Too many attempts. Try again in a minute."
    if not check_password(password):
        _failed_logins.append(now)
        return 401, "Incorrect password."
    return None


@router.get("/login")
async def login_page(
    next: str | None = None,
    access_token: str | None = Cookie(default=None),
):
    target = _safe_next(next)
    if verify_token(access_token):
        return RedirectResponse(target, status_code=303)
    return shell_response()


class LoginBody(BaseModel):
    password: str
    next: str = "/"


@router.post("/api/login")
async def login_api(request: Request, body: LoginBody):
    target = _safe_next(body.next)
    refused = _attempt(body.password)
    if refused:
        status, message = refused
        headers = {"Retry-After": "60"} if status == 429 else None
        return JSONResponse({"error": message}, status_code=status, headers=headers)
    response = JSONResponse({"ok": True, "next": target})
    response.set_cookie(
        key=_COOKIE,
        value=create_token(),
        httponly=True,
        secure=request.url.scheme == "https"
        or settings.analytics_origin == f"https://{request.url.netloc}",
        max_age=_COOKIE_MAX_AGE,
        samesite="lax",
    )
    return response


@router.post("/login")
async def login(
    request: Request,
    password: str = Form(...),
    next: str = Form(default="/"),
):
    target = _safe_next(next)
    refused = _attempt(password)
    if refused:
        status, message = refused
        headers = {"Retry-After": "60"} if status == 429 else None
        return JSONResponse({"error": message, "next": target}, status_code=status, headers=headers)
    response = RedirectResponse(target, status_code=303)
    response.set_cookie(
        key=_COOKIE,
        value=create_token(),
        httponly=True,
        secure=request.url.scheme == "https"
        or settings.analytics_origin == f"https://{request.url.netloc}",
        max_age=_COOKIE_MAX_AGE,
        samesite="lax",
    )
    return response


@router.post("/logout")
async def logout():
    response = RedirectResponse("/login", status_code=303)
    response.delete_cookie(_COOKIE)
    return response

def configure_sso(app: FastAPI):
    app.state.google = None
    if not (settings.google_client_id and settings.google_client_secret
            and settings.google_allowed_email.strip()
            and settings.analytics_origin.startswith("https://")
            and len(settings.jwt_secret) >= 32
            and settings.jwt_secret != type(settings).model_fields["jwt_secret"].default):
        return
    from authlib.integrations.starlette_client import OAuth
    from starlette.middleware.sessions import SessionMiddleware

    app.add_middleware(
        SessionMiddleware, secret_key=settings.jwt_secret, session_cookie="__Host-arr-oidc",
        max_age=600, https_only=True, same_site="lax",
    )
    app.state.google = OAuth().register(
        "google",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={"scope": "openid email", "code_challenge_method": "S256"},
    )


@router.get("/api/login/options")
async def login_options(request: Request):
    return {"google": request.app.state.google is not None}


@router.get("/auth/google")
async def google_login(request: Request, next: str = "/"):
    provider = request.app.state.google
    if provider is None:
        raise HTTPException(404)
    request.session["next"] = _safe_next(next)
    return await provider.authorize_redirect(request, settings.analytics_origin + "/auth/callback")


@router.get("/auth/callback")
async def google_callback(request: Request):
    provider = request.app.state.google
    if provider is None:
        raise HTTPException(404)
    target = _safe_next(request.session.pop("next", "/"))
    try:
        # Authlib checks state, signature, issuer, audience, expiry and nonce.
        token = await provider.authorize_access_token(request)
        claims = token.get("userinfo") or {}
    except Exception:
        return RedirectResponse("/login?sso=failed", status_code=303)
    finally:
        request.session.clear()
    if (not token.get("id_token") or claims.get("email_verified") is not True
            or claims.get("email", "").casefold() != settings.google_allowed_email.strip().casefold()):
        return RedirectResponse("/login?sso=failed", status_code=303)
    response = RedirectResponse(target, status_code=303)
    response.set_cookie(_COOKIE, create_token(), httponly=True, secure=True,
                        max_age=_COOKIE_MAX_AGE, samesite="lax")
    return response
