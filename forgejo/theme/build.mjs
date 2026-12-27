import { mkdir, copyFile, readdir, readFile, writeFile, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Hct, SchemeTonalSpot, MaterialDynamicColors, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import { materialBase, MATERIAL_SEEDS } from "./tokens.mjs";
import { dockData, familyThemes } from "./colors.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");

/* Contrast fitting. Brand colors stay as written for fills; text that sits on
   the theme's backgrounds (links, syntax, muted copy) is nudged toward black
   or white until it reads at `min` against every background it lands on. */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (a, b, t) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));

function fit(fg, backgrounds, min) {
  if (!/^#[0-9a-f]{6}$/i.test(fg)) return fg;
  const bgs = backgrounds.filter((bg) => /^#[0-9a-f]{6}$/i.test(bg));
  const worst = (c) => Math.min(...bgs.map((bg) => contrast(c, bg)));
  if (worst(fg) >= min) return fg;
  const darkBg = bgs.reduce((sum, bg) => sum + luminance(bg), 0) / bgs.length < 0.18;
  const target = darkBg ? "#ffffff" : "#000000";
  for (let t = 0.02; t <= 1; t += 0.02) {
    const next = mix(fg, target, t);
    if (worst(next) >= min) return next;
  }
  return target;
}

/* Derive the text-on-background tokens from a palette. */
function finish(tokens) {
  const grounds = [tokens.paper, tokens.surface, tokens.surface2, tokens.codeBg];
  const syntax = Object.fromEntries(
    Object.entries(tokens.syntax).map(([key, value]) => [key, fit(value, [tokens.codeBg, tokens.surface], 5)]),
  );
  return {
    ...tokens,
    link: fit(tokens.link ?? tokens.accent, grounds, 4.6),
    muted: fit(tokens.muted, grounds, 4.6),
    textOk: fit(tokens.ok, grounds, 4.6),
    textDanger: fit(tokens.danger, grounds, 4.6),
    textWarn: fit(tokens.warn, grounds, 4.6),
    titleMuted: fit(mix(tokens.titleFg, tokens.titleBg, 0.3), [tokens.titleBg], 4.6),
    syntax,
  };
}

function materialTokens(seed, dark) {
  const source = Hct.fromInt(argbFromHex(seed.hex));
  const scheme = new SchemeTonalSpot(source, dark, 0);
  const role = (name) => hexFromArgb(MaterialDynamicColors[name].getArgb(scheme));

  const primary = role("primary");
  const onPrimary = role("onPrimary");
  const surface = role("surface");
  const surfaceLow = role("surfaceContainerLow");
  const surfaceContainer = role("surfaceContainer");
  const surfaceHigh = role("surfaceContainerHigh");
  const onSurface = role("onSurface");
  const onSurfaceVariant = role("onSurfaceVariant");
  const outlineVariant = role("outlineVariant");
  const tertiary = role("tertiary");
  const primaryContainer = role("primaryContainer");
  const onPrimaryContainer = role("onPrimaryContainer");

  return {
    paper: surface,
    surface: surfaceLow,
    surface2: surfaceContainer,
    ink: onSurface,
    muted: onSurfaceVariant,
    line: outlineVariant,
    accent: primary,
    onAccent: onPrimary,
    highlight: primaryContainer,
    onHighlight: onPrimaryContainer,
    codeBg: surfaceHigh,
    nav: surfaceContainer,
    hover: `color-mix(in srgb, ${primary} 10%, transparent)`,
    active: `color-mix(in srgb, ${primary} 18%, transparent)`,
    danger: role("error"),
    ok: dark ? "#34d399" : "#1f7a4c",
    warn: dark ? "#fbbf24" : "#92400e",
    radiusCard: "16px",
    radiusControl: "12px",
    buttonRadius: "999px",
    borderCard: `1px solid ${outlineVariant}`,
    shadowCard: dark
      ? "0 1px 2px rgba(0,0,0,.4), 0 4px 10px rgba(0,0,0,.3)"
      : "0 1px 2px rgba(0,0,0,.10), 0 2px 6px rgba(0,0,0,.06)",
    titleBg: surfaceHigh,
    titleFg: onSurface,
    fontUi: materialBase.fontUi,
    fontDisplay: materialBase.fontDisplay,
    fontMono: materialBase.fontMono,
    displayWeight: materialBase.displayWeight,
    displayTracking: materialBase.displayTracking,
    uiLetter: materialBase.uiLetter,
    buttonTransform: materialBase.buttonTransform,
    syntax: {
      keyword: primary,
      string: tertiary,
      number: dark ? "#f5d033" : "#8b5000",
      comment: onSurfaceVariant,
      function: role("secondary"),
      type: role("tertiary"),
    },
  };
}

const STAMP = `/* Hallmark · checked: 2026-11-17 · genre: modern-minimal (inferred) · scope: app
 * shape: app screen · floor: 0 FAIL · fixed: 10 · reflex: reviewed
 * answered F7 · one card recipe and one field recipe are the app shell; content differs, chrome does not
 * built: the project · redesign: polish · v2.0.0 */
`;

function themeCss({ family, slug, name, dark, tokens, version }) {
  const vars = [
    ["--theme-family", `"${family}"`],
    ["--theme-name", `"${name}"`],
    ["--paper", tokens.paper],
    ["--surface", tokens.surface],
    ["--surface-2", tokens.surface2],
    ["--ink", tokens.ink],
    ["--muted", tokens.muted],
    ["--line", tokens.line],
    ["--accent", tokens.accent],
    ["--link", tokens.link],
    ["--text-ok", tokens.textOk],
    ["--text-danger", tokens.textDanger],
    ["--text-warn", tokens.textWarn],
    ["--title-muted", tokens.titleMuted],
    ["--on-accent", tokens.onAccent],
    ["--highlight", tokens.highlight],
    ["--on-highlight", tokens.onHighlight],
    ["--code-bg", tokens.codeBg],
    ["--nav", tokens.nav],
    ["--hover", tokens.hover],
    ["--active", tokens.active],
    ["--danger", tokens.danger],
    ["--ok", tokens.ok],
    ["--warn", tokens.warn],
    ["--radius-card", tokens.radiusCard],
    ["--radius-control", tokens.radiusControl],
    ["--button-radius", tokens.buttonRadius],
    ["--border-card", tokens.borderCard],
    ["--shadow-card", tokens.shadowCard],
    // Offset shadows in dump and sleeck. Ink in light mode; in dark mode ink
    // is a pale color and a pale slab under every card glared, so it's black.
    ["--shadow-ink", dark ? "#000000" : tokens.ink],
    // Popovers sit one step above the page: the lighter surface in light
    // mode, the raised one in dark mode.
    ["--pop", dark ? tokens.surface2 : tokens.surface],
    [
      "--shadow-pop",
      dark
        ? "0 18px 40px -12px rgb(0 0 0 / 0.75), 0 2px 8px rgb(0 0 0 / 0.45)"
        : "0 18px 40px -14px rgb(40 30 20 / 0.30), 0 2px 6px rgb(40 30 20 / 0.10)",
    ],
    ["--title-bg", tokens.titleBg],
    ["--title-fg", tokens.titleFg],
    ["--font-ui", tokens.fontUi],
    ["--font-display", tokens.fontDisplay],
    ["--font-mono", tokens.fontMono],
    ["--display-weight", tokens.displayWeight],
    ["--display-tracking", tokens.displayTracking],
    ["--ui-letter", tokens.uiLetter],
    ["--button-transform", tokens.buttonTransform],
    ["--syn-keyword", tokens.syntax.keyword],
    ["--syn-string", tokens.syntax.string],
    ["--syn-number", tokens.syntax.number],
    ["--syn-comment", tokens.syntax.comment],
    ["--syn-function", tokens.syntax.function],
    ["--syn-type", tokens.syntax.type],
  ]
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n");

  return `${STAMP}/* ${name} — generated by build.mjs; edit tokens.mjs, not this file. */
@import url("./theme-forgejo-${dark ? "dark" : "light"}.css");
@import url("../themes/fonts.css?v=${version}");
@import url("../themes/base.css?v=${version}");
@import url("../themes/chrome.css?v=${version}");
@import url("../themes/chroma.css?v=${version}");

:root {
${vars}
}
`;
}

async function copyDir(from, to) {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) await copyDir(src, dst);
    else await copyFile(src, dst);
  }
}

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(join(dist, "css"), { recursive: true });
  await mkdir(join(dist, "themes"), { recursive: true });
  await mkdir(join(dist, "img"), { recursive: true });

  for (const file of ["base.css", "chrome.css", "chroma.css", "fonts.css", "profile.css", "profile.js", "settings-dock.css", "settings-dock.js", "quirk.css", "quirk.js"]) {
    const src = join(here, "src", file);
    if (!existsSync(src)) throw new Error(`missing ${src}`);
    await copyFile(src, join(dist, "themes", file));
  }

  // The dock's list of families and colors comes from the same tokens as the
  // stylesheets, so it can't offer a theme that wasn't built.
  const dock = join(dist, "themes", "settings-dock.js");
  const dockSource = await readFile(dock, "utf8");
  if (!dockSource.includes("__FAMILIES__")) throw new Error("settings-dock.js lost its __FAMILIES__ placeholder");
  await writeFile(dock, dockSource.replace("__FAMILIES__", () => JSON.stringify(dockData())));

  // web-haptics ships as two ES module chunks; fold them into one file the
  // dock can import() on the first tap.
  const haptics = await Bun.build({
    entrypoints: [join(here, "node_modules", "web-haptics", "dist", "index.mjs")],
    format: "esm",
    minify: true,
  });
  if (!haptics.success) throw new Error(haptics.logs.join("\n"));
  await writeFile(join(dist, "themes", "web-haptics.js"), await haptics.outputs[0].text());

  await copyDir(join(here, "assets", "fonts"), join(dist, "themes", "fonts"));
  await copyDir(join(here, "assets", "img"), join(dist, "img"));

  // The theme file's own URL carries Forgejo's version, which doesn't change
  // when only our CSS does. Stamping the imports with a content hash makes a
  // deploy reach browsers without a hard refresh.
  const shared = await Promise.all(["fonts.css", "base.css", "chrome.css", "chroma.css"].map((f) => readFile(join(here, "src", f))));
  const version = createHash("sha256").update(Buffer.concat(shared)).digest("hex").slice(0, 10);

  const themes = [];
  for (const { family, slug, mode, name, tokens } of familyThemes()) {
    themes.push({ slug, name, mode });
    await writeFile(join(dist, "css", `theme-${slug}.css`), themeCss({ family, slug, name, dark: mode === "dark", tokens: finish(tokens), version }));
  }

  for (const seed of MATERIAL_SEEDS) {
    for (const dark of [false, true]) {
      const slug = `material-${seed.slug}-${dark ? "dark" : "light"}`;
      themes.push({ slug, name: `Material · ${seed.name}`, mode: dark ? "dark" : "light" });
      await writeFile(
        join(dist, "css", `theme-${slug}.css`),
        themeCss({ family: "material", slug, name: `Material · ${seed.name}`, dark, tokens: finish(materialTokens(seed, dark)), version }),
      );
    }
  }

  await writeFile(
    join(dist, "manifest.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), themes, seeds: MATERIAL_SEEDS }, null, 2) + "\n",
  );

  // app.ini.snippet documents what deploy.sh sets.
  const snippet = join(here, "app.ini.snippet");
  await writeFile(snippet, (await readFile(snippet, "utf8")).replace(/^THEMES = .*$/m, () => `THEMES = ${themes.map((t) => t.slug).join(",")}`));

  console.log(`built ${themes.length} themes`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
