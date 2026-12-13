/* Build every skin into app/css/skins/<id>.css, bundle the appearance menu
   into app/js/main.mjs and copy the fonts it needs into app/fonts.

   Each skin file is self-contained: @font-face rules for its fonts, the
   light palette on body[data-themes], the dark palette under Nextcloud's
   own data-theme-dark / system-dark selectors, then the shared component
   rules from src/. Swapping skins at runtime is swapping one <link>. */

import fs from "node:fs";
import path from "node:path";
import { formatHex, interpolate, parse, wcagContrast, converter } from "culori";
import { Hct, SchemeTonalSpot, MaterialDynamicColors, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import { skins, SKIN_ORDER, MATERIAL_SEEDS, FONT_FILES } from "./tokens.mjs";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const APP = path.join(ROOT, "app");
const FONT_SRC = path.join(ROOT, "../../forgejo/theme/assets/fonts");
const toRgb = converter("rgb");

const hex = (c) => {
  const p = parse(c);
  if (!p) throw new Error(`bad color ${c}`);
  return formatHex(p);
};
const mix = (a, b, t) => formatHex(interpolate([hex(a), hex(b)], "oklab")(t));
const rgbTriplet = (c) => {
  const { r, g, b } = toRgb(parse(hex(c)));
  return [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(",");
};
const contrast = (a, b) => wcagContrast(hex(a), hex(b));
const isBright = (c) => contrast(c, "#000") > contrast(c, "#fff");

/* Push fg toward black or white until it reads at `min` on every ground. */
function fit(fg, grounds, min = 4.5) {
  let c = hex(fg);
  const worst = (x) => Math.min(...grounds.map((g) => contrast(x, g)));
  if (worst(c) >= min) return c;
  const target = isBright(grounds[0]) ? "#000000" : "#ffffff";
  for (let t = 0.04; t <= 1; t += 0.04) {
    const next = mix(fg, target, t);
    if (worst(next) >= min) return next;
  }
  return target;
}

function materialPalette(seed, dark) {
  const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex(seed.hex)), dark, 0);
  const role = (name) => hexFromArgb(MaterialDynamicColors[name].getArgb(scheme));
  return {
    paper: role("surfaceContainer"),
    card: role("surface"),
    ink: role("onSurface"),
    muted: role("onSurfaceVariant"),
    accent: role("primary"),
    onAccent: role("onPrimary"),
    line: role("outlineVariant"),
    soft: role("surfaceContainerHigh"),
    accentSoft: role("secondaryContainer"),
    onAccentSoft: role("onSecondaryContainer"),
  };
}

/* Semantic palette -> resolved tokens -> Nextcloud variables. */
function resolve(p, skin, dark) {
  const t = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, hex(v)]));
  /* Button labels sit on the accent. Deepen the fill, never the label. */
  if (contrast(t.onAccent, t.accent) < 4.5) {
    const away = isBright(t.onAccent) ? "#000000" : "#ffffff";
    for (let s = 0.03; s <= 0.6 && contrast(t.onAccent, t.accent) < 4.5; s += 0.03) t.accent = mix(hex(p.accent), away, s);
  }
  t.accentSoft ??= mix(t.card, t.accent, dark ? 0.22 : 0.16);
  t.onAccentSoft ??= fit(mix(t.accent, t.ink, 0.35), [t.accentSoft], 4.5);
  t.muted = fit(t.muted, [t.card, t.paper, t.soft], 4.5);
  t.accentText = fit(t.accent, [t.card, t.paper], 4.5);
  t.hover = mix(t.card, t.ink, dark ? 0.07 : 0.05);
  t.softHover = mix(t.soft, t.ink, dark ? 0.08 : 0.06);
  t.lineStrong = mix(t.line, t.ink, 0.25);
  t.lineMax = fit(mix(t.line, t.ink, 0.55), [t.card], 3);
  t.accentHover = mix(t.accent, t.onAccent, 0.12);
  t.accentSoftHover = mix(t.accentSoft, t.ink, 0.06);
  t.shadow ??= t.ink;
  t.border = skin.borderColor === "accentLine" ? t.line : skin.style === "stamp" ? t.ink : t.line;
  return t;
}

const stack = (font, fallback) => `"${font[0]}", ${fallback}`;
const SANS_FALLBACK = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji'";
const MONO_FALLBACK = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

function varsBlock(t, skin, dark) {
  const v = {
    /* skin tokens, used by src/*.css */
    "--tafs-paper": t.paper,
    "--tafs-card": t.card,
    "--tafs-ink": t.ink,
    "--tafs-muted": t.muted,
    "--tafs-accent": t.accent,
    "--tafs-on-accent": t.onAccent,
    "--tafs-accent-text": t.accentText,
    "--tafs-accent-soft": t.accentSoft,
    "--tafs-on-accent-soft": t.onAccentSoft,
    "--tafs-line": t.line,
    "--tafs-soft": t.soft,
    "--tafs-soft-hover": t.softHover,
    "--tafs-border-color": t.border,
    "--tafs-shadow-color": t.shadow,
    "--tafs-pop": t.pop ? hex(t.pop) : t.accent,
    "--tafs-folder": dark ? t.accent : mix(t.accent, t.ink, 0.3),
    "--tafs-logo-filter": dark ? "brightness(0) invert(1)" : "brightness(0)",

    /* Nextcloud */
    "--color-main-background": t.card,
    "--color-main-background-rgb": rgbTriplet(t.card),
    "--color-main-background-translucent": `rgba(${rgbTriplet(t.card)}, .97)`,
    "--color-main-background-blur": `rgba(${rgbTriplet(t.card)}, .9)`,
    "--color-background-hover": t.hover,
    "--color-background-dark": t.soft,
    "--color-background-darker": t.softHover,
    "--color-placeholder-light": t.soft,
    "--color-placeholder-dark": t.softHover,
    "--color-main-text": t.ink,
    "--color-text-maxcontrast": t.muted,
    "--color-text-maxcontrast-default": t.muted,
    "--color-text-maxcontrast-background-blur": t.muted,
    "--color-border": t.line,
    "--color-border-dark": t.lineStrong,
    "--color-border-maxcontrast": t.lineMax,
    "--color-scrollbar": `${t.lineStrong} transparent`,
    "--color-primary": t.accent,
    "--color-primary-text": t.onAccent,
    "--color-primary-hover": t.accentHover,
    "--color-primary-light": t.accentSoft,
    "--color-primary-light-text": t.onAccentSoft,
    "--color-primary-light-hover": t.accentSoftHover,
    "--color-primary-element": t.accent,
    "--color-primary-element-hover": t.accentHover,
    "--color-primary-element-text": t.onAccent,
    "--color-primary-element-text-dark": mix(t.onAccent, t.accent, 0.15),
    "--color-primary-element-light": t.accentSoft,
    "--color-primary-element-light-hover": t.accentSoftHover,
    "--color-primary-element-light-text": t.onAccentSoft,
    "--gradient-primary-background": `linear-gradient(40deg, ${t.accent} 0%, ${t.accentHover} 100%)`,
    "--primary-invert-if-bright": isBright(t.accent) ? "invert(100%)" : "no",
    "--primary-invert-if-dark": isBright(t.accent) ? "no" : "invert(100%)",
    "--color-background-plain": t.paper,
    "--color-background-plain-text": t.ink,
    "--background-image-invert-if-bright": isBright(t.paper) ? "invert(100%)" : "no",
    "--color-text-selection": t.ink,
    "--color-background-selection": t.accentSoft,
    "--font-face": stack(skin.fonts.sans, SANS_FALLBACK),
    "--tafs-font-display": stack(skin.fonts.display, SANS_FALLBACK),
    "--tafs-font-mono": stack(skin.fonts.mono, MONO_FALLBACK),
    "--tafs-display-weight": String(skin.displayWeight),
    "--border-radius-small": skin.radius.small,
    "--border-radius-element": skin.radius.element,
    "--border-radius-container": skin.radius.container,
    "--border-radius-container-large": skin.radius.large,
    "--border-radius": "var(--border-radius-small)",
    "--border-radius-large": "var(--border-radius-element)",
    "--tafs-border-width": skin.borderWidth,
  };
  return Object.entries(v).map(([k, val]) => `\t${k}: ${val};`).join("\n");
}

function fontFaces(skin) {
  const slugs = [...new Set([skin.fonts.sans[1], skin.fonts.display[1], skin.fonts.mono[1]])];
  const fams = { [skin.fonts.sans[1]]: skin.fonts.sans[0], [skin.fonts.display[1]]: skin.fonts.display[0], [skin.fonts.mono[1]]: skin.fonts.mono[0] };
  const out = [];
  for (const slug of slugs) {
    for (const f of FONT_FILES[slug]) {
      out.push(`@font-face { font-family: "${fams[slug]}"; src: url("../../fonts/${f.file}") format("woff2"); font-weight: ${f.weight}; font-style: normal; font-display: swap; }`);
    }
  }
  return { css: out.join("\n"), files: slugs.flatMap((s) => FONT_FILES[s].map((f) => f.file)) };
}

const read = (f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const shared = read("skin.css");
const menu = read("menu.css");
const styleCss = { stamp: read("style-stamp.css"), sketch: read("style-sketch.css"), material: read("style-material.css"), flat: "" };

function skinCss(id, skin, light, dark) {
  const { css: faces, files } = fontFaces(skin);
  const lightT = resolve(light, skin, false);
  const darkT = resolve(dark, skin, true);
  const css = `/* tafskin: ${skin.label}${id !== skin.key ? ` (${id})` : ""}. Generated by build.mjs; edit tokens.mjs and src/. */
${faces}

body[data-themes] {
${varsBlock(lightT, skin, false)}
}
@media (prefers-color-scheme: dark) {
	body[data-themes][data-theme-default] {
${varsBlock(darkT, skin, true).replace(/^\t/gm, "\t\t")}
	}
}
body[data-themes][data-theme-dark] {
${varsBlock(darkT, skin, true)}
}

${shared}
${menu}
${styleCss[skin.style] ?? ""}`;
  return { css, files, lightT, darkT };
}

/* ── build ─────────────────────────────────────────────────────────────── */
fs.rmSync(path.join(APP, "css/skins"), { recursive: true, force: true });
fs.mkdirSync(path.join(APP, "css/skins"), { recursive: true });
fs.mkdirSync(path.join(APP, "fonts"), { recursive: true });

const manifest = { skins: [], seeds: MATERIAL_SEEDS.map(({ slug, name, hex }) => ({ slug, name, hex })) };
const usedFonts = new Set();
const report = [];

function emit(id, skin, light, dark, extra = {}) {
  const { css, files, lightT, darkT } = skinCss(id, { ...skin, key: extra.family ?? id }, light, dark);
  fs.writeFileSync(path.join(APP, "css/skins", `${id}.css`), css);
  files.forEach((f) => usedFonts.add(f));
  manifest.skins.push({
    id,
    family: extra.family ?? id,
    label: skin.label,
    seed: extra.seed,
    font: skin.fonts.display[0],
    light: { paper: lightT.paper, card: lightT.card, ink: lightT.ink, accent: lightT.accent },
    dark: { paper: darkT.paper, card: darkT.card, ink: darkT.ink, accent: darkT.accent },
  });
  for (const [mode, t] of [["light", lightT], ["dark", darkT]]) {
    report.push({ id, mode, ink: contrast(t.ink, t.card), muted: Math.min(contrast(t.muted, t.card), contrast(t.muted, t.paper)), onAccent: contrast(t.onAccent, t.accent), onSoft: contrast(t.onAccentSoft, t.accentSoft) });
  }
}

for (const key of SKIN_ORDER) {
  const skin = skins[key];
  if (key === "material") {
    for (const seed of MATERIAL_SEEDS) {
      emit(`material-${seed.slug}`, skin, materialPalette(seed, false), materialPalette(seed, true), { family: "material", seed: seed.slug });
    }
  } else {
    emit(key, skin, skin.light, skin.dark);
  }
}

/* "Nextcloud": stock Nextcloud, untouched. Only the appearance menu is
   styled, and its tokens point at Nextcloud's own variables so it follows
   whatever theme and primary color the account has. */
fs.writeFileSync(
  path.join(APP, "css/skins/nextcloud.css"),
  `/* tafskin: Nextcloud (stock look, appearance menu only). Generated by build.mjs. */
body[data-themes] {
	--tafs-paper: var(--color-background-plain, var(--color-main-background));
	--tafs-card: var(--color-main-background);
	--tafs-ink: var(--color-main-text);
	--tafs-muted: var(--color-text-maxcontrast);
	--tafs-accent: var(--color-primary-element);
	--tafs-on-accent: var(--color-primary-element-text);
	--tafs-accent-text: var(--color-primary-element);
	--tafs-accent-soft: var(--color-primary-element-light);
	--tafs-on-accent-soft: var(--color-primary-element-light-text);
	--tafs-line: var(--color-border);
	--tafs-soft: var(--color-background-hover);
	--tafs-soft-hover: var(--color-background-dark);
	--tafs-border-color: var(--color-border);
	--tafs-border-width: 1px;
	--tafs-font-display: var(--font-face);
}
/* the stock header sits on the background image, so match its icons */
body[data-themes] #header .tafskin-trigger {
	color: var(--color-background-plain-text) !important;
}
body[data-themes] #header .tafskin-trigger:hover,
body[data-themes] #header .tafskin-trigger[aria-expanded="true"] {
	background: rgba(255, 255, 255, .14) !important;
}

${menu}`,
);
manifest.skins.push({
  id: "nextcloud",
  family: "nextcloud",
  label: "Nextcloud",
  font: "system-ui",
  light: { paper: "#ffffff", card: "#ffffff", ink: "#222222", accent: "#00679e" },
  dark: { paper: "#171717", card: "#171717", ink: "#ebebeb", accent: "#0091f2" },
});

for (const f of usedFonts) fs.copyFileSync(path.join(FONT_SRC, f), path.join(APP, "fonts", f));
for (const f of fs.readdirSync(path.join(APP, "fonts"))) if (!usedFonts.has(f)) fs.rmSync(path.join(APP, "fonts", f));
fs.writeFileSync(path.join(ROOT, "src/manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

/* PHP needs the list of valid ids to validate cookies and API input. */
fs.writeFileSync(
  path.join(APP, "lib/Skins.php"),
  `<?php\n\ndeclare(strict_types=1);\n\n// Generated by build.mjs.\nnamespace OCA\\TafSkin;\n\nfinal class Skins {\n\tpublic const DEFAULT = 'taf';\n\tpublic const IDS = [${manifest.skins.map((s) => `'${s.id}'`).join(", ")}];\n\n\tpublic static function valid(?string $id): bool {\n\t\treturn $id !== null && in_array($id, self::IDS, true);\n\t}\n}\n`,
);

const result = await Bun.build({ entrypoints: [path.join(ROOT, "src/main.js")], minify: true, target: "browser", format: "esm" });
if (!result.success) {
  console.error(result.logs);
  process.exit(1);
}
fs.mkdirSync(path.join(APP, "js"), { recursive: true });
const js = await result.outputs[0].text();
fs.writeFileSync(path.join(APP, "js/main.mjs"), js);
/* the optional background-image layer, loaded on top of any skin */
fs.copyFileSync(path.join(ROOT, "src/background.css"), path.join(APP, "css/background.css"));

const bad = report.filter((r) => r.ink < 4.5 || r.muted < 4.5 || r.onAccent < 4.5 || r.onSoft < 4.5);
console.log(`built ${manifest.skins.length} skins, ${usedFonts.size} fonts, js ${(js.length / 1024).toFixed(1)} KiB`);
if (bad.length) {
  console.log("contrast below 4.5:1");
  for (const r of bad) console.log(`  ${r.id} ${r.mode}: ink ${r.ink.toFixed(2)} muted ${r.muted.toFixed(2)} onAccent ${r.onAccent.toFixed(2)} onSoft ${r.onSoft.toFixed(2)}`);
  if (process.argv.includes("--strict")) process.exit(1);
}
