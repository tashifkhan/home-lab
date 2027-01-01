"""Serve the built TanStack Start SPA from the FastAPI process."""

from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse


def web_dir() -> Path:
    configured = os.environ.get("WEB_DIR")
    if configured:
        return Path(configured).resolve()
    return (Path(__file__).resolve().parent.parent / "web" / "dist" / "client").resolve()


def has_build() -> bool:
    root = web_dir()
    return (root / "_shell.html").is_file() or (root / "index.html").is_file()


def shell_path() -> Path:
    root = web_dir()
    shell = root / "_shell.html"
    return shell if shell.is_file() else root / "index.html"


_SHELL_FALLBACK = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>arr.tashif.codes</title></head>
<body style="background:#000;color:#ece0d6;font-family:system-ui;padding:32px">
<p>The dashboard frontend has not been built yet. Run <code>bun run build</code> in <code>dashboard/web</code>.</p>
</body></html>"""


def shell_response(status_code: int = 200) -> HTMLResponse:
    headers = {"Cache-Control": "no-cache, no-store, must-revalidate"}
    if not has_build():
        return HTMLResponse(_SHELL_FALLBACK, status_code=status_code, headers=headers)
    return HTMLResponse(shell_path().read_text(), status_code=status_code, headers=headers)


def register_web_assets(app: FastAPI) -> None:
    """Serve hashed build assets. SPA routes are registered by each page router."""

    @app.get("/assets/{path:path}", include_in_schema=False)
    async def web_asset(path: str):
        root = web_dir()
        target = (root / "assets" / path).resolve()
        assets = (root / "assets").resolve()
        if not target.is_file() or not target.is_relative_to(assets):
            raise HTTPException(status_code=404, detail="Not found")
        return FileResponse(
            target,
            headers={"Cache-Control": "public, max-age=31536000, immutable"},
        )
