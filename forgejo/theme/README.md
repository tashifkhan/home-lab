# Forgejo theme + profile landing

Source for the git.taf.sh look: 34 themes across eleven families, a settings
dock, a guest landing page, a 404 page, ember (the pixel flame mascot), and the
profile view with contribution heatmap and stats.

## Build

```sh
bun install
bun run build
bun run check
```

`dist/` is generated. Do not edit it by hand; edit `tokens.mjs` and `src/`.

## Deploy

```sh
SSH_OPTS="-J mac-pro" ./deploy.sh
```

The script:

1. builds and contrast-checks every theme,
2. tars the remote `custom/` directory into `~/forgejo-custom-<stamp>.tgz`,
3. syncs CSS, fonts, images, the three template hooks and `pages/`,
4. sets `APP_NAME`, `[ui]`, `[server]` and `[service]` in `app.ini` idempotently
   (the theme list comes from `dist/manifest.json`),
5. restarts `forgejo`,
6. checks the root, the theme CSS and the heatmap API.

## Layout

- `tokens.mjs` — the only file to edit for palette changes. Material expands
  through `@material/material-color-utilities` at build time.
- `build.mjs` fits text tokens to their backgrounds. `--accent` stays the
  brand color for fills. `--link`, `--muted`, `--text-ok/danger/warn`,
  `--title-muted` and the six `--syn-*` colors get pushed toward black or
  white until they read at 4.5:1 on paper, surface, surface-2 and code-bg.
  `check.mjs` fails the build if any of those pairs drops below 4.5.
- `src/base.css` — semantic tokens → Forgejo variables.
- `src/chrome.css` — components and family flourishes.
- `src/chroma.css` — syntax, diff and console colors.
- `src/profile.css`, `src/profile.js` — heatmap, stats and the profile mount.
- `src/settings-dock.css`, `src/settings-dock.js` — the appearance dock in the
  bottom-right corner: color mode, the ten families (Material with its seeds),
  haptics and reduce motion. It mirrors the dock on taf.sh.
- Guests keep the theme in `localStorage["crt-theme"]`. Signed-in users get the
  new stylesheet at once and the dock posts it to Forgejo in the background.
- Haptics (`crt-haptics`) and reduce motion (`crt-reduce-motion`, which sets
  `data-reduce-motion` on `<html>`) are per browser. `header.tmpl` restores the
  motion flag before paint. `web-haptics` is bundled into
  `dist/themes/web-haptics.js` and only fetched on the first tap with haptics on.
- `templates/` — `header.tmpl`, `footer.tmpl`, `extra_links.tmpl`, synced to
  `custom/templates/custom/`.
- `templates/landing.tmpl` — the landing page body, included as
  `custom/landing`: hero with ember, ticker, taf.sh and tashif.codes cards,
  product cards (logos from `/<org>.png`), recent pushes, latest blog posts
  (live from tashif.codes RSS, three static fallbacks), the office cats, and
  contact (me@taf.sh, LinkedIn, GitHub, X via tashif.codes/twitter).
- `pages/` — full page overrides synced to `custom/templates/`:
  `home.tmpl` (guests: just the landing), `user/dashboard/dashboard.tmpl`
  (signed in: the landing, then the upstream heatmap, feed and repo list
  under "your desk") and `status/404.tmpl`. All copy Forgejo 17.0.2's markup; diff them against
  upstream after a major upgrade.
- `assets/img/cats/` — the office cats: `thinking.jpg` (taf's avatar),
  `wizard.jpg` (tashifkhanSR's avatar), `cool.jpg` (tashifkhansitg's avatar),
  `xmas.jpg`. `cat.svg` is the dancing pixel cat. Swap or add photos here and
  reference them in `pages/home.tmpl`.
- `src/quirk.css`, `src/quirk.js` — the fun layer: ember in the bottom-left
  corner on screens 1280px and wider (click to talk, "send ember to bed" hides
  it via `localStorage["crt-ember-bed"]`), clickable kaomoji, the landing's
  repo list, a tab-title pout while the tab is hidden, and a Konami-code rain.
  Everything respects reduce motion.
- Families: taf, dump, sleeck, simple, bubblegum, sketch, blueprint (taf.sh's
  drafting grid), terminal (after CodeTrace: near-black, periwinkle glow, `$` prompts, Space Grotesk),
  catppuccin (Latte/Mocha), meow (ginger and cream, paw prints), plus
  Material seeds. Add a family in
  `tokens.mjs` (`FAMILY_ORDER` too), the dock's `FAMILIES` list and regex in
  `settings-dock.js`, and any flourishes at the end of `chrome.css`.
- `assets/fonts/` — latin woff2 files, self-hosted.
- `assets/img/` — the git.taf.sh logo (ember, the pixel flame) as SVG and PNG, the favicon, the opaque apple-touch icon, and the animated `ember.svg`.

## Notes

- Root: guests get `pages/home.tmpl` (`LANDING_PAGE = home`), signed-in users
  the dashboard. There is no redirect.
- Forgejo links `logo.svg` and the favicons without a version, and browsers
  keep them six hours. `quirk.css` swaps the navbar logo with `content:
  url(...?v=N)` and `header.tmpl` re-points the favicon links. Bump both `v`s
  when the logo changes.
- `quirk.js` also replaces the book icon on repos without an avatar with a
  two-letter monogram, and on a profile whose repo list is empty it shows the
  user's orgs instead.
- `?tab=activity` is skipped by the custom heatmap because Forgejo already
  renders one there.
- The theme CSS URL carries Forgejo's version query, which only changes on a
  Forgejo upgrade. Its `@import`s carry a hash of the shared CSS, so a deploy
  reaches browsers without a hard refresh. Bump the `?v=` in the templates
  when `profile.*`, `settings-dock.*` or `quirk.*` change.
