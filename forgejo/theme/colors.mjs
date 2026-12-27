/* Every family's colors. The first color of a family is its hand-tuned pair in
   tokens.mjs; the rest come from skin-pack.json, worn over the family's own
   corners, borders, shadows and fonts.

   skin-pack.json is a copy. dump-core's scripts/skin-pack/skin-pack.mjs builds
   it for this forge, taf.sh, tashif.codes and dump.

   A theme is one stylesheet per family, color and mode. Slugs that existed
   before colors did (taf-light, terminal-dark, material-teal-dark) keep their
   names, because Forgejo stores the slug on the account. The other colors are
   <family>-<color>-<mode>. Catppuccin's flavours exist in one mode only: Mocha
   is dark and shows Latte by day, so there is no light Mocha to build. */
import { readFileSync } from "node:fs";
import { families, materialBase, FAMILY_ORDER, MATERIAL_SEEDS } from "./tokens.mjs";

const pack = Object.fromEntries(JSON.parse(readFileSync(new URL("./skin-pack.json", import.meta.url), "utf8")).map((s) => [s.id, s]));
/** Family key here to its style in the pack. */
const PACK_ID = { taf: "studio", simple: "classic", terminal: "codetrace" };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;

/** Fills need 3:1 on the paper. Latte's pink and peach are paler than that. */
function fill(accent, paper) {
  const target = lum(paper) < 0.18 ? "#ffffff" : "#000000";
  for (let t = 0; t < 1; t += 0.02) {
    const next = t ? mix(accent, target, t) : accent;
    const ink = contrast("#ffffff", next) >= 4.5 ? "#ffffff" : mix(next, "#000000", 0.88);
    if (contrast(next, paper) >= 3.05 && contrast(ink, next) >= 4.5) return { accent: next, onAccent: ink };
  }
  return { accent: target, onAccent: paper };
}

/** Borders and shadows that carry the palette, for families whose papers change with the color. */
const EDGES = {
  terminal: (p, dark) => (dark ? { shadowCard: `0 0 0 1px rgba(255, 255, 255, 0.015), 0 12px 32px -18px color-mix(in srgb, ${p.accent} 22%, transparent)` } : {}),
  sleeck: (p, dark) => ({ borderCard: `3px solid ${dark ? p.line : "#000000"}`, titleBg: "#000000", titleFg: p.highlight }),
  bubblegum: (p, dark) => ({ borderCard: `2px solid ${p.edge}`, shadowCard: dark ? "4px 4px 0 #000000" : "4px 4px 0 #191713", titleBg: p.surface }),
  blueprint: (p, dark) => ({ borderCard: `1px solid ${dark ? p.line : mix(p.line, p.ink, 0.15)}`, titleBg: dark ? p.raised : p.ink, titleFg: dark ? p.ink : p.paper }),
  catppuccin: (p, dark) => ({
    nav: p.surface,
    borderCard: `1px solid ${p.line}`,
    shadowCard: dark
      ? `0 1px 2px rgba(0, 0, 0, 0.4), 0 6px 20px -10px color-mix(in srgb, ${p.accent} 25%, transparent)`
      : `0 1px 2px rgba(76, 79, 105, 0.08), 0 4px 14px -6px color-mix(in srgb, ${p.accent} 12%, transparent)`,
  }),
  meow: (p, dark) => ({ borderCard: `1.5px solid ${p.line}`, shadowCard: `0 3px 0 ${dark ? mix(p.paper, "#000000", 0.4) : p.line}`, titleBg: dark ? p.raised : p.ink, titleFg: dark ? p.ink : p.paper }),
  fleet: (p) => ({ borderCard: `1px solid ${p.surface}` }),
  zed: (p) => ({ borderCard: `1px solid ${p.line}` }),
};

/** Families whose colors only swap the accent keep their tuned papers. */
const ACCENT_ONLY = new Set(["taf", "simple", "dump", "terminal", "sketch"]);

function wear(key, p, mode) {
  const base = families[key][mode];
  const dark = mode === "dark";
  // The forge also sets text in the accent (repo titles), so Fleet's dark fill
  // gives way to its brighter link color.
  const { accent, onAccent } = fill(key === "fleet" ? p.link : p.accent, ACCENT_ONLY.has(key) ? base.paper : p.paper);
  const color = {
    accent,
    onAccent,
    link: p.link,
    highlight: p.highlight,
    onHighlight: p.onHighlight,
    hover: `color-mix(in srgb, ${accent} ${dark ? 10 : 8}%, transparent)`,
    active: `color-mix(in srgb, ${accent} ${dark ? 18 : 14}%, transparent)`,
  };
  if (ACCENT_ONLY.has(key)) {
    return { ...base, ...color, ...EDGES[key]?.(p, dark), syntax: { ...base.syntax, keyword: p.syntax.keyword } };
  }
  return {
    ...base,
    paper: p.paper,
    surface: p.surface,
    surface2: p.raised,
    ink: p.ink,
    muted: p.muted,
    line: p.line,
    codeBg: p.well,
    nav: p.paper,
    danger: p.danger,
    ok: p.ok,
    warn: p.warn,
    titleBg: p.well,
    titleFg: p.ink,
    ...color,
    ...EDGES[key]?.(p, dark),
    syntax: p.syntax,
  };
}

/** Fleet and Zed have no hand-tuned pair: their first color is the pack's. */
const fromPack = (key) => !families[key].light.paper;

/**
 * Families in dock order, each with its colors:
 * { id, name, group?, groupName?, mode?, pair?, slugs: { light, dark } }.
 */
export const colorsOf = Object.fromEntries(
  FAMILY_ORDER.map((key) => {
    const style = pack[PACK_ID[key] ?? key];
    const own = style.colors;
    // The forge's Dump is ink with a yellow marker; pink is one of its colors.
    const list = key === "dump" ? [{ id: "ink", name: "Ink" }, ...own] : own;
    const first = list[0];
    const isBase = (c) => c === first || (first.pair !== undefined && c.id === first.pair);
    const slug = (c, mode) => (isBase(c) ? `${key}-${mode}` : `${key}-${c.id}-${mode}`);
    const shown = (c, mode) => (c.mode && c.mode !== mode ? list.find((o) => o.id === c.pair) : c);
    return [
      key,
      list.map((c) => ({
        id: c.id,
        name: c.name,
        ...(c.group && { group: c.group, groupName: c.groupName }),
        ...(c.mode && { mode: c.mode, pair: c.pair }),
        slugs: { light: slug(shown(c, "light"), "light"), dark: slug(shown(c, "dark"), "dark") },
        base: isBase(c),
        light: c.light,
        dark: c.dark,
      })),
    ];
  }),
);

/** Every non-Material theme to build: slug, names and raw tokens. */
export function* familyThemes() {
  for (const key of FAMILY_ORDER) {
    const family = families[key];
    const seen = new Set();
    for (const c of colorsOf[key]) {
      for (const mode of ["light", "dark"]) {
        if (c.mode && c.mode !== mode) continue;
        const slug = c.slugs[mode];
        if (seen.has(slug)) continue;
        seen.add(slug);
        const tuned = c.base && !fromPack(key);
        yield {
          family: key,
          slug,
          mode,
          name: c.base ? family.name : `${family.name} · ${c.name}`,
          tokens: tuned ? family[mode] : wear(key, c[mode], mode),
        };
      }
    }
  }
}

export const allSlugs = () => [
  ...[...familyThemes()].map((t) => t.slug),
  ...MATERIAL_SEEDS.flatMap((s) => ["light", "dark"].map((mode) => `material-${s.slug}-${mode}`)),
];

/** What the settings dock needs, written into settings-dock.js by build.mjs. */
export function dockData() {
  const preview = (t) => [t.paper, t.ink, t.accent === t.ink ? t.highlight : t.accent];
  const themes = Object.fromEntries([...familyThemes()].map((t) => [t.slug, t.tokens]));
  const list = FAMILY_ORDER.map((key) => ({
    id: key,
    label: families[key].label ?? families[key].name,
    font: families[key].light.fontDisplay,
    colors: colorsOf[key].map(({ base, light, dark, ...c }) => ({ ...c, light: preview(themes[c.slugs.light]), dark: preview(themes[c.slugs.dark]) })),
  }));
  list.push({
    id: "material",
    label: "Material",
    font: materialBase.fontDisplay,
    colors: MATERIAL_SEEDS.map((s) => {
      const p = pack.material.colors.find((c) => c.id === s.slug);
      return { id: s.slug, name: s.name, slugs: { light: `material-${s.slug}-light`, dark: `material-${s.slug}-dark` }, light: [p.light.paper, p.light.ink, s.hex], dark: [p.dark.paper, p.dark.ink, p.dark.accent] };
    }),
  });
  return list;
}
