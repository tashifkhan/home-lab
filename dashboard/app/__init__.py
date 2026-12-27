import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .routers import analytics, auth, dashboard, go, health, tailscale
from .services.analytics import sampler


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
    app.mount("/static", StaticFiles(directory="static"), name="static")
    app.include_router(auth.router)
    app.include_router(dashboard.router)
    app.include_router(health.router)
    app.include_router(tailscale.router)
    app.include_router(analytics.router)
    # last: owns the /{slug} catch-all, so every other route matches first
    app.include_router(go.router)
    return app
