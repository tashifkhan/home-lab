import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from .routers import analytics, auth, dashboard, go, health, tailscale
from .services.analytics import sampler
from .web import register_web_assets, shell_response


@asynccontextmanager
async def lifespan(app):
    task = asyncio.create_task(sampler())
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)


def create_app() -> FastAPI:
    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)
    auth.configure_sso(app)
    app.mount("/static", StaticFiles(directory="static"), name="static")
    app.include_router(auth.router)
    app.include_router(dashboard.router)
    app.include_router(health.router)
    app.include_router(tailscale.router)
    app.include_router(analytics.router)
    register_web_assets(app)
    # last: owns the /{slug} catch-all, so every other route matches first
    app.include_router(go.router)

    @app.exception_handler(StarletteHTTPException)
    async def http_exception(request: Request, exc: StarletteHTTPException):
        if (
            exc.status_code == 404
            and "text/html" in request.headers.get("accept", "")
            and not request.url.path.startswith(("/api/", "/static/", "/assets/"))
        ):
            return shell_response(404)
        return JSONResponse(
            {"detail": exc.detail},
            status_code=exc.status_code,
            headers=getattr(exc, "headers", None),
        )

    return app
