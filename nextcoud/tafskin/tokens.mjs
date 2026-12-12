/* Skin palettes for Nextcloud, ported from telegram-drive/web/src/theme.css.
   This is the only file to edit for palette changes. Colors can be any CSS
   color culori parses (hex, oklch); build.mjs resolves them to hex because
   Nextcloud also needs "r,g,b" triplets for its translucent variables.

   Per mode:
     paper   page background behind the sidebar and header
     card    the floating content card, menus, dialogs
     ink     body text
     muted   secondary text (fitted to 4.5:1 at build time)
     accent  buttons, active states, folder icons
     onAccent text on accent
     line    hairlines and input borders
     soft    chips, hover wells, grid tiles
   Optional: accentSoft / onAccentSoft (selected rows, active nav item),
   shadow (stamp shadow color). */

export const MATERIAL_SEEDS = [
  { slug: "purple", name: "Purple", hex: "#6750a4" },
  { slug: "blue", name: "Blue", hex: "#0b57d0" },
  { slug: "teal", name: "Teal", hex: "#006a6a" },
  { slug: "green", name: "Green", hex: "#386a20" },
  { slug: "amber", name: "Amber", hex: "#8b5000" },
  { slug: "red", name: "Red", hex: "#b3261e" },
  { slug: "rose", name: "Rose", hex: "#984061" },
];

const FLAT = { style: "flat", borderWidth: "1px" };
const STAMP = { style: "stamp", borderWidth: "2px" };

export const SKIN_ORDER = ["taf", "zine", "sleeck", "bubblegum", "simple", "sketch", "material"];

export const skins = {
  taf: {
    label: "taf.sh",
    ...FLAT,
    fonts: { sans: ["Inter", "inter"], display: ["Inter Tight", "inter-tight"], mono: ["IBM Plex Mono", "ibm-plex-mono"] },
    radius: { small: "6px", element: "10px", container: "14px", large: "18px" },
    displayWeight: 650,
    light: { paper: "#f6f1e9", card: "#fdfaf4", ink: "#171615", muted: "#5f5956", accent: "#0f7a6c", onAccent: "#ffffff", line: "#ded4c5", soft: "#ece5da" },
    dark: { paper: "#0e0d0d", card: "#151313", ink: "#f2f1f0", muted: "#a19c9b", accent: "#4fd1c5", onAccent: "#04211f", line: "#2c2828", soft: "#1c1a1a" },
  },
  zine: {
    label: "Dump",
    ...STAMP,
    fonts: { sans: ["IBM Plex Sans", "ibm-plex-sans"], display: ["Anton", "anton"], mono: ["JetBrains Mono", "jetbrains-mono"] },
    radius: { small: "3px", element: "6px", container: "8px", large: "10px" },
    displayWeight: 400,
    light: { paper: "#f6f3ea", card: "#fffef8", ink: "#191713", muted: "#5c564e", accent: "#f2e14c", onAccent: "#191713", line: "#d9d2c3", soft: "#ebe4d4", accentSoft: "#fbf3b5", onAccentSoft: "#191713", shadow: "#191713", pop: "#ff5d8f" },
    dark: { paper: "#0c0e11", card: "#15181d", ink: "#f0f3f6", muted: "#949ea8", accent: "#f5d033", onAccent: "#0c0e11", line: "#282f38", soft: "#191d23", accentSoft: "#3a3417", onAccentSoft: "#f0f3f6", shadow: "#000000", pop: "#ff578f" },
  },
  sleeck: {
    label: "sleeck",
    ...STAMP,
    fonts: { sans: ["DM Sans", "dm-sans"], display: ["Space Mono", "space-mono"], mono: ["Space Mono", "space-mono"] },
    radius: { small: "4px", element: "8px", container: "10px", large: "14px" },
    displayWeight: 700,
    light: { paper: "#e0d6ff", card: "#ffffff", ink: "#000000", muted: "#51446a", accent: "#c4f042", onAccent: "#000000", line: "#ad9bcf", soft: "#cec1ed", accentSoft: "#e9fab8", onAccentSoft: "#000000", shadow: "#000000" },
    dark: { paper: "#1a1333", card: "#0f0c1a", ink: "#e8e0ff", muted: "#b9accf", accent: "#c4f042", onAccent: "#000000", line: "#45365f", soft: "#241a40", accentSoft: "#2f3a17", onAccentSoft: "#e8e0ff", shadow: "#e8e0ff" },
  },
  bubblegum: {
    label: "Bubblegum",
    ...STAMP,
    borderColor: "accentLine",
    fonts: { sans: ["Antic", "antic"], display: ["Antic", "antic"], mono: ["JetBrains Mono", "jetbrains-mono"] },
    radius: { small: "8px", element: "12px", container: "16px", large: "20px" },
    displayWeight: 400,
    light: { paper: "oklch(0.9399 0.0203 345.6985)", card: "oklch(0.9498 0.0500 86.8891)", ink: "oklch(0.4712 0 0)", muted: "oklch(0.4712 0 0)", accent: "oklch(0.6209 0.1801 348.1385)", onAccent: "#ffffff", line: "oklch(0.6209 0.1801 348.1385)", soft: "oklch(0.8800 0.0504 212.0952)", shadow: "#b5487c" },
    dark: { paper: "oklch(0.2497 0.0305 234.1628)", card: "oklch(0.2902 0.0299 233.5352)", ink: "oklch(0.9306 0.0197 349.0785)", muted: "oklch(0.7794 0.0803 4.1330)", accent: "oklch(0.9195 0.0801 87.6670)", onAccent: "oklch(0.2497 0.0305 234.1628)", line: "oklch(0.7794 0.0803 4.1330)", soft: "oklch(0.2713 0.0086 255.5780)", shadow: "#08151d" },
  },
  simple: {
    label: "Simple",
    ...FLAT,
    fonts: { sans: ["Lexend", "lexend"], display: ["Lexend", "lexend"], mono: ["JetBrains Mono", "jetbrains-mono"] },
    radius: { small: "6px", element: "10px", container: "14px", large: "18px" },
    displayWeight: 600,
    light: { paper: "oklch(0.9383 0.0042 236.4993)", card: "#ffffff", ink: "oklch(0.3211 0 0)", muted: "oklch(0.4461 0.0263 256.8018)", accent: "oklch(0.6397 0.1720 36.4421)", onAccent: "#ffffff", line: "oklch(0.9022 0.0052 247.8822)", soft: "oklch(0.9670 0.0029 264.5419)" },
    dark: { paper: "#09090f", card: "#0d0e15", ink: "#dce1ec", muted: "#9ea5b8", accent: "oklch(0.6397 0.1720 36.4421)", onAccent: "#ffffff", line: "#1a1d2a", soft: "#11131c" },
  },
  sketch: {
    label: "Sketch",
    style: "sketch",
    borderWidth: "1.5px",
    fonts: { sans: ["Kalam", "kalam"], display: ["Kalam", "kalam"], mono: ["Recursive Mono Casual", "recursive-mono-casual"] },
    radius: { small: "6px", element: "10px", container: "14px", large: "18px" },
    displayWeight: 700,
    light: { paper: "#ffffff", card: "#f6f4ef", ink: "#111111", muted: "#5d5a55", accent: "#2447c7", onAccent: "#ffffff", line: "#d9d5cc", soft: "#eeebe4", accentSoft: "#eef1fd", onAccentSoft: "#111111" },
    dark: { paper: "#17181b", card: "#1f2024", ink: "#ecebe7", muted: "#a8a59e", accent: "#93a8ff", onAccent: "#17181b", line: "#3a3b40", soft: "#27282d", accentSoft: "#22273a", onAccentSoft: "#ecebe7" },
  },
  material: {
    label: "Material",
    style: "material",
    borderWidth: "1px",
    fonts: { sans: ["Google Sans Flex", "google-sans-flex"], display: ["Google Sans Flex", "google-sans-flex"], mono: ["JetBrains Mono", "jetbrains-mono"] },
    radius: { small: "8px", element: "20px", container: "16px", large: "28px" },
    displayWeight: 500,
    /* light/dark come from MATERIAL_SEEDS at build time */
  },
};

/* woff2 files per font family slug, copied from forgejo/theme/assets/fonts. */
export const FONT_FILES = {
  inter: [{ file: "inter-latin-wght-normal.woff2", weight: "100 900" }],
  "inter-tight": [{ file: "inter-tight-latin-wght-normal.woff2", weight: "100 900" }],
  "ibm-plex-mono": [
    { file: "ibm-plex-mono-400.woff2", weight: "400" },
    { file: "ibm-plex-mono-500.woff2", weight: "500" },
    { file: "ibm-plex-mono-600.woff2", weight: "600" },
  ],
  "ibm-plex-sans": [
    { file: "ibm-plex-sans-400.woff2", weight: "400" },
    { file: "ibm-plex-sans-500.woff2", weight: "500" },
    { file: "ibm-plex-sans-600.woff2", weight: "600 700" },
  ],
  anton: [{ file: "anton-400.woff2", weight: "400" }],
  "jetbrains-mono": [
    { file: "jetbrains-mono-400.woff2", weight: "400" },
    { file: "jetbrains-mono-500.woff2", weight: "500" },
    { file: "jetbrains-mono-700.woff2", weight: "600 700" },
  ],
  "dm-sans": [
    { file: "dm-sans-400.woff2", weight: "400" },
    { file: "dm-sans-500.woff2", weight: "500" },
    { file: "dm-sans-700.woff2", weight: "600 700" },
  ],
  "space-mono": [
    { file: "space-mono-400.woff2", weight: "400" },
    { file: "space-mono-700.woff2", weight: "600 700" },
  ],
  antic: [{ file: "antic-400.woff2", weight: "400 700" }],
  lexend: [{ file: "lexend-latin-wght-normal.woff2", weight: "100 900" }],
  kalam: [
    { file: "kalam-400.woff2", weight: "400 500" },
    { file: "kalam-700.woff2", weight: "600 700" },
  ],
  "recursive-mono-casual": [{ file: "recursive-mono-casual.woff2", weight: "300 1000" }],
  "google-sans-flex": [{ file: "google-sans-flex-latin-wght-normal.woff2", weight: "100 1000" }],
};
