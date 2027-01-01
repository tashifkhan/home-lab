# syntax=docker/dockerfile:1.7
# One image, one process. FastAPI serves the API and the built TanStack Start SPA on one port.

# ── web: build the TanStack Start app as a static SPA ──
FROM oven/bun:1.4.5 AS web
WORKDIR /web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile
COPY web/ ./
RUN bun run build

FROM python:3.12-slim

RUN pip install --no-cache-dir uv==0.14.0

WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY . .
RUN rm -rf /app/web
COPY --from=web /web/dist/client /app/web

ENV WEB_DIR=/app/web

EXPOSE 4200

CMD ["/app/.venv/bin/uvicorn", "main:app", "--host", "0.0.0.0", "--port", "4200"]
