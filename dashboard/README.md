# arr.tashif.codes

FastAPI dashboard for the home lab: service cards with live health dots, a
Tailscale device page, and short redirects.

## Short links

Every service has a slug that redirects from the dashboard host:

```
arr.tashif.codes/t3      → http://${MAC_AIR_IP}:3773
arr.tashif.codes/taflix  → https://taflix.tashif.codes
```

The target is the service's public hostname when it has one, and its Tailscale
address otherwise. `/go/<slug>` works the same as `/<slug>`; slugs are
case-insensitive. Hitting a shortcut while signed out lands on `/login?next=…`
and continues to the service afterwards.

Slugs live next to each service in `app/data/services.py` (`slug` plus optional
`aliases`); `_build_shortcuts()` refuses to start if two services claim the same
key or a key shadows a real route (`login`, `api`, `static`, …).

| Path | Service | Aliases |
| --- | --- | --- |
| `/drive` | Drive · Nextcloud | `/nextcloud`, `/nc`, `/files` |
| `/taflix` | Taflix · Jellyfin | `/jellyfin`, `/watch` |
| `/encode` | Encode · Tdarr | `/tdarr`, `/transcode` |
| `/manage` | Manage · Seerr | `/seerr`, `/jellyseerr`, `/requests` |
| `/homarr` | Homarr · Homarr | — |
| `/torrent` | Torrent · qBittorrent | `/qbit`, `/qbittorrent`, `/qb` |
| `/crawl` | Crawl · Prowlarr | `/prowlarr`, `/indexers` |
| `/shows` | Shows · Sonarr | `/sonarr`, `/tv` |
| `/movies` | Movies · Radarr | `/radarr`, `/films` |
| `/music` | Music · Lidarr | `/lidarr` |
| `/books` | Books · Readarr | `/readarr`, `/ebooks` |
| `/tasks` | Tasks · Nextcloud Tasks | `/todo` |
| `/office` | Office · Nextcloud Office | `/nextcloud-office` |
| `/docs` | Docs · Euro-Office | `/eurooffice`, `/euro-office` |
| `/pdf` | PDF · BentoPDF | `/bentopdf` |
| `/search` | Search · SearXNG | `/searx`, `/searxng` |
| `/dump` | Dump · dump.lab | `/zine` |
| `/git` | Git · Forgejo | `/forgejo`, `/repo` |
| `/gateway` | Gateway · Relay Room | `/llm`, `/ai` |
| `/relay` | Relay · Relay Room | `/relayroom`, `/console` |
| `/t3` | T3 · T3 Code | `/t3code`, `/agent` |

`/go` lists all of them in the UI; `/api/shortcuts` returns the same as JSON.

## Run

The UI is a TypeScript SPA built with TanStack Start, TanStack Router, TanStack
Query, shadcn/ui (Base UI), Tailwind CSS v4 and the React Compiler. FastAPI
serves the built shell and `/assets` alongside the JSON API.

```sh
cd web && bun install && bun run build   # build the SPA into web/dist/client
cd .. && uv run main.py                  # dev, :4200
docker compose up -d --build             # standalone, exposes port 4200
```

For UI development, run FastAPI on :4200 and `bun run dev` in `web/` (:3000
proxies `/api`, `/login` and `/logout`). `bun run typecheck` checks the
TypeScript, and `bun run build` regenerates `src/routeTree.gen.ts`.

The appearance picker (palette icon) stores the selected Material color theme,
shade, mode, shape preset, corner scale and motion preference in `localStorage`
so the inline boot script applies them before first paint.

Config comes from `.env` (see `.env.example`): dashboard password, JWT secret,
and Tailscale OAuth credentials for the network page.

## Battery levels

The Network page shows a battery level next to any device that reports one.
The VPS reads battery levels from monitor samples less than 30 seconds old.
Standalone Linux deployments can also read local batteries. Other machines
run `agents/battery_agent.py`, which serves `GET /battery` on their Tailscale
IP at port 8399. The dashboard polls every IP in `BATTERY_AGENT_IPS`, which
defaults to `MAC_AIR_TS_IP`.

To install the agent on a Mac:

```
dashboard/agents/install-mac.sh
```

It copies the script to `~/.local/bin/battery-agent` and loads the
`sh.taf.battery-agent` launchd agent, bound to the Mac's Tailscale IP only.

## Analytics

Open `/analytics` or press 4. See [the collection plan and deployment guide](analytics.md)
for machine enrollment, sudo controls, Docker and Nginx Proxy Manager counters,
history retention and verification.

Choose Battery drain in Usage to see average discharge in watts per time bucket.
Linux reads power or current and voltage. macOS reads AppleSmartBattery current
and voltage. This excludes wall power. Older charge history has no wattage.

## VPS deployment

Run this in the dashboard directory on the proxy VPS.

```sh
docker compose -f docker-compose.yml -f compose.vps.yml up -d --build
```

The override joins Nginx Proxy Manager's Docker network and publishes no host
ports. Point the proxy at `http://arr-dashboard:4200`. Keep the Compose project
name `arr-dashboard` to reuse the history volume. The VPS uses the Docker host
gateway for its own SSH monitor. The other monitors accept the VPS Tailscale
address. The home monitor uses port 8401 because Tailscale SSH owns port 22.
Keep the matching port in `ANALYTICS_HOSTS` and the pinned host key in
`.analytics/known_hosts`. Keep `.env` and `.analytics` outside version control.

GitHub Actions builds and uploads the static client, checks TypeScript and runs
the Python tests. The Docker image also builds the client for direct deployments.
One Uvicorn process runs the background sampler and serves the SPA and API.

## Optional Google sign-in

Register `https://arr.tashif.codes/auth/callback` as the Google web client's
redirect URI. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
`GOOGLE_ALLOWED_EMAIL` in the VPS environment. Set `ANALYTICS_ORIGIN` to
`https://arr.tashif.codes` and use a private random JWT secret of at least 32
characters. Recreate the container. Only the verified email you specified
can sign in through Google. Password login remains available.
