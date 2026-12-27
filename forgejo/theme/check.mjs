import { readFile, readdir, stat } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { allSlugs, dockData } from "./colors.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");

const hex = (value) => {
  const match = /^#([0-9a-f]{6})$/i.exec((value || "").trim());
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const lin = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

function contrast(a, b) {
  const ca = hex(a);
  const cb = hex(b);
  if (!ca || !cb) return null;
  const la = 0.2126 * lin(ca[0]) + 0.7152 * lin(ca[1]) + 0.0722 * lin(ca[2]);
  const lb = 0.2126 * lin(cb[0]) + 0.7152 * lin(cb[1]) + 0.0722 * lin(cb[2]);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

function varsFrom(css) {
  const out = {};
  for (const match of css.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[match[1]] = match[2].trim();
  return out;
}

const expected = allSlugs();

const failures = [];
const warnings = [];
const files = (await readdir(join(dist, "css"))).filter((f) => f.startsWith("theme-") && f.endsWith(".css"));
if (files.length !== expected.length) failures.push(`expected ${expected.length} themes, found ${files.length}`);

// Accounts have these saved. A rename would drop them back to the default theme.
for (const slug of ["taf", "dump", "sleeck", "simple", "bubblegum", "sketch", "blueprint", "terminal", "catppuccin", "meow", "material-purple"]) {
  for (const mode of ["light", "dark"]) if (!expected.includes(`${slug}-${mode}`)) failures.push(`${slug}-${mode}: saved on accounts, but no longer built`);
}
// Every color the dock offers has a stylesheet in both modes.
for (const family of dockData()) {
  for (const color of family.colors) {
    for (const mode of ["light", "dark"]) if (!expected.includes(color.slugs[mode])) failures.push(`${family.id}/${color.id}: no ${mode} theme ${color.slugs[mode]}`);
  }
}

for (const slug of expected) {
  const path = join(dist, "css", `theme-${slug}.css`);
  let css;
  try {
    css = await readFile(path, "utf8");
  } catch {
    failures.push(`${slug}: missing theme file`);
    continue;
  }

  const size = (await stat(path)).size;
  if (size > 45 * 1024) warnings.push(`${slug}: ${(size / 1024).toFixed(1)} KB`);

  for (const needle of [
    './theme-forgejo-',
    '../themes/fonts.css?v=',
    '../themes/base.css?v=',
    '../themes/chrome.css?v=',
    '../themes/chroma.css?v=',
  ]) {
    if (!css.includes(needle)) failures.push(`${slug}: missing import ${needle}`);
  }

  const vars = varsFrom(css);
  for (const key of [
    "paper",
    "surface",
    "surface-2",
    "ink",
    "muted",
    "line",
    "accent",
    "on-accent",
    "highlight",
    "on-highlight",
    "code-bg",
    "link",
    "title-muted",
    "radius-card",
    "font-ui",
    "font-mono",
  ]) {
    if (!vars[key]) failures.push(`${slug}: missing --${key}`);
  }

  const pairs = [
    ["ink/paper", vars.ink, vars.paper, 4.5],
    ["on-accent/accent", vars["on-accent"], vars.accent, 4.5],
    ["muted/paper", vars.muted, vars.paper, 4.5],
    ["on-highlight/highlight", vars["on-highlight"], vars.highlight, 4.5],
    ["accent/paper", vars.accent, vars.paper, 3],
    // Text tokens build.mjs fits to every background they land on.
    ...["paper", "surface", "surface-2", "code-bg"].flatMap((bg) => [
      [`link/${bg}`, vars.link, vars[bg], 4.5],
      [`muted/${bg}`, vars.muted, vars[bg], 4.5],
      [`text-ok/${bg}`, vars["text-ok"], vars[bg], 4.5],
      [`text-danger/${bg}`, vars["text-danger"], vars[bg], 4.5],
      [`text-warn/${bg}`, vars["text-warn"], vars[bg], 4.5],
    ]),
    ...["keyword", "string", "number", "comment", "function", "type"].map((k) => [`syn-${k}/code-bg`, vars[`syn-${k}`], vars["code-bg"], 4.5]),
    ["title-fg/title-bg", vars["title-fg"], vars["title-bg"], 4.5],
    ["title-muted/title-bg", vars["title-muted"], vars["title-bg"], 4.5],
  ];
  for (const [label, a, b, min] of pairs) {
    const ratio = contrast(a, b);
    if (ratio === null) {
      failures.push(`${slug}: ${label} is not a 6-digit hex (${a} / ${b})`);
    } else if (ratio < min) {
      failures.push(`${slug}: ${label} ${ratio.toFixed(2)} < ${min}`);
    }
  }
}

for (const warning of warnings) console.warn(`warn: ${warning}`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`ok: ${expected.length} themes, contrast and imports pass`);
