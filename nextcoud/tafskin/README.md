# tafskin

A Nextcloud app that gives drive.tashif.codes the Telegram Drive look: a paper
page, a transparent header with a pill search, sidebar pills and the content
in one floating card. It ships the seven Telegram Drive skins (taf.sh, Dump,
sleeck, Bubblegum, Simple, Sketch, Material with seven seed colors), each in
light and dark, plus a "Nextcloud" option that keeps the stock look and only
adds the appearance menu.

## Using it

- The palette button in the header opens the quick menu: mode, theme, the
  Material color and haptics. Guests get the same button in the bottom-right
  corner of the login page.
- Personal settings → Appearance and accessibility has the same controls as
  preview cards, above Nextcloud's own theme list.
- The skin is saved to the account (`occ user:setting <uid> tafskin skin`) and
  to a `tafskin` cookie, so the login page matches after you sign out.
- Mode is Nextcloud's own light/dark/system theme. The menu calls the theming
  API, so it and Nextcloud's picker always agree.
- Haptics are per browser (`localStorage["tafskin-haptics"]`), off by default.
- "Background image" puts the account's Nextcloud background (Personal settings →
  Appearance → Background) behind the skin, under a wash of the paper color, with a
  frosted sidebar. Off by default, saved per account (`occ user:setting <uid> tafskin
  background 1`). The server adds `css/background.css` only when it's on.
- The admin default for new accounts and guests:
  `occ config:app:set tafskin default_skin --value=zine`

## Build and deploy

```sh
bun install
./deploy.sh            # builds with --strict, rsyncs app/, runs occ upgrade + app:enable
```

Bump `<version>` in `app/appinfo/info.xml` when CSS or JS changes. That is
Nextcloud's cache buster for app assets. A new version puts Nextcloud into
"update required" (503) until `occ upgrade` runs; `deploy.sh` always runs it.

`app/css`, `app/js`, `app/fonts`, `app/lib/Skins.php` and `src/manifest.json`
are generated. Edit `tokens.mjs` and `src/`.

## Layout

- `tokens.mjs` holds the palettes, ported from `telegram-drive/web/src/theme.css`.
  Material is expanded from its seeds with `@material/material-color-utilities`.
- `build.mjs` resolves every color to hex (Nextcloud needs `r,g,b` triplets),
  deepens an accent until its button label reads at 4.5:1, and fits muted text
  and accent text the same way. `--strict` fails the build below 4.5:1.
- Each `app/css/skins/<id>.css` is self-contained: its own `@font-face` rules,
  the light palette on `body[data-themes]`, the dark palette under Nextcloud's
  `data-theme-dark` and system-dark selectors, then `src/skin.css` and one of
  `src/style-{stamp,sketch,material}.css`. Switching skins swaps one `<link>`.
- `src/menu.css` styles the menu and settings section for every skin.
  `app/css/skins/nextcloud.css` is only that file, with its tokens pointed at
  Nextcloud's own variables.
- Grid view in Files follows Drive: folders are one-line tiles, files are
  preview cards, and files start on a new line after the folders.
- `src/main.js` is the menu and settings section, bundled to `app/js/main.mjs`.
- `app/lib/Listener/InjectSkin.php` adds the stylesheet, script and a
  `tafskin-skin` meta tag on every template page, including login.

## Limits

- Euro-Office runs in its own iframe and keeps its own look.
- The skin overrides Nextcloud's per-user primary color and background image.
- Selectors target Nextcloud 35's markup. Check Files, the header search and
  the login page after a major Nextcloud upgrade.
