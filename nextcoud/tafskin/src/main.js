/* Appearance controls for Nextcloud: a palette button in the header (or a
   floating one on guest pages) and a full section in Personal settings →
   Appearance. Skin = which stylesheet is linked; mode = Nextcloud's own
   light/dark/system theme, so the two stay in sync with the stock UI. */

import manifest from "./manifest.json";
import { WebHaptics } from "web-haptics";

const SKINS = manifest.skins;
const SEEDS = manifest.seeds;
const COOKIE = "tafskin";
const MODE_KEY = "tafskin-mode";
const HAPTICS_KEY = "tafskin-haptics";
const MODES = [
  { id: "light", label: "Light", theme: "light" },
  { id: "dark", label: "Dark", theme: "dark" },
  { id: "system", label: "System", theme: "default" },
];

const ICON = {
  palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-1.8a1.6 1.6 0 0 0-1.2 2.7A1.6 1.6 0 0 1 13.8 21 12 12 0 0 1 12 22Z"/><circle cx="13.5" cy="6.5" r="1" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1" fill="currentColor"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
  dark: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  system: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

/* ── environment ── */
const head = document.head;
const loggedIn = () => Boolean(head.dataset.user);
const token = () => head.dataset.requesttoken || window.OC?.requestToken || "";
const webroot = () => window.OC?.webroot ?? "";
const appUrl = (p) => (window.OC?.generateUrl ? window.OC.generateUrl(p) : `${webroot()}/index.php${p}`);
const skinLink = () => document.querySelector('link[rel="stylesheet"][href*="/tafskin/css/skins/"]');

function currentSkin() {
  const meta = document.querySelector('meta[name="tafskin-skin"]')?.content;
  if (SKINS.some((s) => s.id === meta)) return meta;
  const m = skinLink()?.getAttribute("href")?.match(/\/skins\/([a-z0-9-]+)\.css/);
  return m?.[1] ?? "taf";
}

function currentMode() {
  const b = document.body;
  if (b.hasAttribute("data-theme-dark")) return "dark";
  if (b.hasAttribute("data-theme-light")) return "light";
  return "system";
}

function resolvedDark() {
  const mode = currentMode();
  return mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

const skinMeta = (id) => SKINS.find((s) => s.id === id) ?? SKINS[0];
const familyOf = (id) => skinMeta(id).family;

/* ── haptics (per browser, like taf.sh) ── */
let engine;
let lastBuzz = -Infinity;
function hapticsOn() {
  try {
    const saved = localStorage.getItem(HAPTICS_KEY);
    if (saved !== null) return saved === "true";
  } catch { /* storage blocked */ }
  return false;
}
function buzz(kind = "light") {
  if (document.hidden || !hapticsOn()) return;
  const now = performance.now();
  if (now - lastBuzz < 100) return;
  lastBuzz = now;
  const ms = { selection: 4, light: 6, success: 8 }[kind] ?? 6;
  try {
    engine ??= new WebHaptics({ debug: false, showSwitch: false });
    void engine.trigger([{ duration: ms, intensity: 1 }]).catch(() => {});
  } catch { /* never break the click */ }
}
function setHaptics(on) {
  try { localStorage.setItem(HAPTICS_KEY, String(on)); } catch { /* optional */ }
  if (!on) engine?.cancel?.();
  if (on) buzz("selection");
  rerender();
}
document.addEventListener("click", (event) => {
  if (!event.isTrusted || !(event.target instanceof Element)) return;
  const control = event.target.closest("a, button, [role='switch'], [role='menuitemradio'], .files-list__row");
  if (!control || control.closest("[disabled], [data-haptic='off']")) return;
  buzz("light");
}, true);

/* ── actions ── */
function setSkin(id) {
  if (!SKINS.some((s) => s.id === id) || id === currentSkin()) return;
  const old = skinLink();
  if (old) {
    const next = old.cloneNode();
    next.href = old.href.replace(/\/skins\/[a-z0-9-]+\.css/, `/skins/${id}.css`);
    next.addEventListener("load", () => old.remove(), { once: true });
    next.addEventListener("error", () => next.remove(), { once: true });
    old.after(next);
  }
  let meta = document.querySelector('meta[name="tafskin-skin"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "tafskin-skin";
    head.append(meta);
  }
  meta.content = id;
  if (bgOn() && id !== "nextcloud") ensureBackgroundCss();
  document.documentElement.classList.toggle("tafskin-nobg", !bgOn() || id === "nextcloud");
  document.cookie = `${COOKIE}=${id}; path=${webroot() || "/"}; max-age=31536000; SameSite=Lax`;
  if (loggedIn()) {
    fetch(appUrl("/apps/tafskin/skin"), {
      method: "PUT",
      headers: { "Content-Type": "application/json", requesttoken: token() },
      body: JSON.stringify({ skin: id }),
    }).catch(() => {});
  }
  buzz("selection");
  rerender();
}

/* ── background image (per account) ── */
const bgMeta = () => document.querySelector('meta[name="tafskin-background"]');
const bgOn = () => bgMeta()?.content === "1";
const bgAvailable = () => loggedIn() && currentSkin() !== "nextcloud";

/* The server adds background.css only when it is on and the skin isn't
   stock Nextcloud; load it on demand otherwise. */
function ensureBackgroundCss() {
  if (document.querySelector('link[href*="/tafskin/css/background.css"]')) return;
  const skin = skinLink();
  if (!skin) return;
  const link = skin.cloneNode();
  link.href = skin.href.replace(/\/skins\/[a-z0-9-]+\.css/, "/background.css");
  skin.after(link);
}

function setBackground(on) {
  let meta = bgMeta();
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "tafskin-background";
    head.append(meta);
  }
  meta.content = on ? "1" : "0";
  document.documentElement.classList.toggle("tafskin-nobg", !on);
  if (on) ensureBackgroundCss();
  fetch(appUrl("/apps/tafskin/background"), {
    method: "PUT",
    headers: { "Content-Type": "application/json", requesttoken: token() },
    body: JSON.stringify({ on }),
  }).catch(() => {});
  buzz("light");
  rerender();
}

function applyModeAttributes(mode) {
  const b = document.body;
  const theme = MODES.find((m) => m.id === mode).theme;
  for (const t of ["light", "dark", "default"]) b.removeAttribute(`data-theme-${t}`);
  b.setAttribute(`data-theme-${theme}`, "");
  const rest = (b.dataset.themes || "").split(",").filter((t) => t && !["light", "dark", "default"].includes(t));
  b.dataset.themes = [theme, ...rest].join(",");
  /* Nextcloud's "plain" theme sheets follow the OS; pin them like its own picker does. */
  document.querySelectorAll('link.theme[href*="plain=1"]').forEach((link) => {
    const media = link.dataset.tafskinMedia ?? link.media;
    link.dataset.tafskinMedia = media;
    link.media = mode === "system" ? media : "not all";
  });
}

function setMode(mode) {
  if (mode === currentMode()) return;
  applyModeAttributes(mode);
  if (loggedIn()) {
    const theme = MODES.find((m) => m.id === mode).theme;
    fetch(`${webroot()}/ocs/v2.php/apps/theming/api/v1/theme/${theme}/enable?format=json`, {
      method: "PUT",
      headers: { "OCS-APIREQUEST": "true", requesttoken: token() },
    }).catch(() => {});
  } else {
    try { localStorage.setItem(MODE_KEY, mode); } catch { /* optional */ }
  }
  buzz("selection");
  rerender();
}

/* ── rendering ── */
function swatch(s, cls = "tafskin-swatch") {
  const c = resolvedDark() ? s.dark : s.light;
  return `<span class="${cls}" style="background:${c.paper};color:${c.ink};font-family:'${s.font}',sans-serif">Aa<i style="background:${c.accent}"></i></span>`;
}

function families() {
  const seen = new Map();
  for (const s of SKINS) if (!seen.has(s.family)) seen.set(s.family, s);
  return [...seen.values()];
}

function familyTarget(family) {
  if (familyOf(currentSkin()) === family) return currentSkin();
  return SKINS.find((s) => s.family === family).id;
}

function modesHtml() {
  const mode = currentMode();
  return `<div class="tafskin-modes" role="radiogroup" aria-label="Color mode">${MODES.map((m) => `<button type="button" class="tafskin-mode" role="radio" data-haptic="off" data-mode="${m.id}" aria-checked="${m.id === mode}">${svg(m.id)}<span>${m.label}</span></button>`).join("")}</div>`;
}

function seedsHtml() {
  const cur = currentSkin();
  if (familyOf(cur) !== "material") return "";
  return `<div class="tafskin-seeds" role="radiogroup" aria-label="Material color">${SEEDS.map((seed) => `<button type="button" class="tafskin-seed" role="radio" data-haptic="off" data-skin="material-${seed.slug}" title="${seed.name}" aria-label="${seed.name}" aria-checked="${cur === `material-${seed.slug}`}" style="background:${seed.hex}"></button>`).join("")}</div>`;
}

function hapticsHtml() {
  return `<button type="button" class="tafskin-row tafskin-plain" role="switch" data-haptic="off" data-haptics aria-checked="${hapticsOn()}"><span>Haptic feedback</span><span class="tafskin-switch"></span></button>`;
}

function backgroundHtml() {
  if (!bgAvailable()) return "";
  return `<button type="button" class="tafskin-row tafskin-plain" role="switch" data-haptic="off" data-background aria-checked="${bgOn()}"><span>Background image</span><span class="tafskin-switch"></span></button>`;
}

function popHtml() {
  const curFamily = familyOf(currentSkin());
  const rows = families().map((s) => `<button type="button" class="tafskin-row" role="menuitemradio" data-haptic="off" data-skin="${familyTarget(s.family)}" aria-checked="${s.family === curFamily}">${swatch(s)}<span>${s.label}</span><span class="tafskin-check">${svg("check")}</span></button>${s.family === "material" && curFamily === "material" ? seedsHtml() : ""}`).join("");
  const settings = loggedIn() ? `<div class="tafskin-sep"></div><a class="tafskin-row tafskin-link" href="${appUrl("/settings/user/theming")}">All appearance settings</a>` : "";
  return `<div class="tafskin-label">Mode</div>${modesHtml()}<div class="tafskin-sep"></div><div class="tafskin-label">Theme</div><div role="radiogroup" aria-label="Theme">${rows}</div><div class="tafskin-sep"></div>${backgroundHtml()}${hapticsHtml()}${settings}`;
}

function cardHtml(s) {
  const c = resolvedDark() ? s.dark : s.light;
  const target = familyTarget(s.family);
  const checked = familyOf(currentSkin()) === s.family;
  return `<button type="button" class="tafskin-card" role="radio" data-haptic="off" data-skin="${target}" aria-checked="${checked}">
    <span class="tafskin-card__preview" style="background:${c.paper};color:${c.ink}">
      <b style="background:${c.ink}"></b>
      <span style="background:${c.accent};opacity:.85"></span>
      <em style="background:${c.card};font-family:'${s.font}',sans-serif">Aa<i style="background:${c.ink}"></i><i style="background:${c.ink};width:60%"></i></em>
    </span>
    <span class="tafskin-card__name">${s.label}</span>
  </button>`;
}

function settingsHtml() {
  return `<h2>Drive theme</h2>
  <p class="tafskin-note">The look of every page: fonts, colors, corners. Saved to your account.</p>
  <div class="tafskin-label">Mode</div>${modesHtml()}
  <p class="tafskin-note">Mode uses Nextcloud's own light and dark themes below, so both pickers stay in sync.</p>
  <div class="tafskin-label">Theme</div>
  <div class="tafskin-cards" role="radiogroup" aria-label="Theme">${families().map(cardHtml).join("")}</div>
  ${seedsHtml()}
  ${bgAvailable() ? `<div class="tafskin-label">Background</div>${backgroundHtml()}
  <p class="tafskin-note">Shows the image picked under Background below, behind the theme. Saved to your account.</p>` : ""}
  <div class="tafskin-label">Feedback</div>
  ${hapticsHtml()}
  <p class="tafskin-note">Haptics are saved per browser and only buzz on phones that support it.</p>`;
}

let trigger;
let pop;
let settingsMount;

function bindControls(root) {
  root.addEventListener("click", (event) => {
    const el = event.target instanceof Element ? event.target.closest("[data-mode], [data-skin], [data-haptics], [data-background]") : null;
    if (!el) return;
    if (el.dataset.mode) setMode(el.dataset.mode);
    else if (el.dataset.skin) setSkin(el.dataset.skin);
    else if ("haptics" in el.dataset) setHaptics(!hapticsOn());
    else if ("background" in el.dataset) setBackground(!bgOn());
  });
}

function rerender() {
  if (pop && !pop.hidden) {
    const focused = document.activeElement?.closest?.("[data-mode], [data-skin], [data-haptics]");
    const key = focused ? [focused.dataset.mode, focused.dataset.skin, "haptics" in focused.dataset, "background" in focused.dataset].join("|") : null;
    pop.innerHTML = popHtml();
    if (key) [...pop.querySelectorAll("button")].find((b) => [b.dataset.mode, b.dataset.skin, "haptics" in b.dataset, "background" in b.dataset].join("|") === key)?.focus();
  }
  if (settingsMount) settingsMount.innerHTML = settingsHtml();
}

function place() {
  const r = trigger.getBoundingClientRect();
  const floating = trigger.classList.contains("tafskin-trigger--floating");
  /* Right-align to the button, but never run off either edge of a phone screen. */
  const width = pop.offsetWidth;
  pop.style.left = `${Math.max(8, Math.min(r.right - width, innerWidth - width - 8))}px`;
  if (floating) {
    pop.style.top = "";
    pop.style.bottom = `${innerHeight - r.top + 8}px`;
  } else {
    pop.style.bottom = "";
    pop.style.top = `${r.bottom + 6}px`;
  }
}

function openPop() {
  pop.innerHTML = popHtml();
  pop.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
  place();
  pop.querySelector('[aria-checked="true"]')?.focus();
}

function closePop(focusTrigger = false) {
  if (pop.hidden) return;
  pop.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  if (focusTrigger) trigger.focus();
}

function mountTrigger() {
  trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "tafskin-trigger";
  trigger.setAttribute("aria-label", "Appearance");
  trigger.setAttribute("aria-haspopup", "true");
  trigger.setAttribute("aria-expanded", "false");
  trigger.title = "Appearance";
  trigger.dataset.haptic = "off";
  trigger.innerHTML = svg("palette");

  pop = document.createElement("div");
  pop.className = "tafskin-pop";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Appearance");
  pop.hidden = true;
  document.body.append(pop);
  bindControls(pop);

  trigger.addEventListener("click", () => (pop.hidden ? openPop() : closePop()));
  document.addEventListener("pointerdown", (e) => {
    if (!pop.hidden && !pop.contains(e.target) && !trigger.contains(e.target)) closePop();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePop(true); });
  addEventListener("resize", () => { if (!pop.hidden) place(); });

  const place_ = () => {
    const end = document.querySelector("#header .header-end");
    if (end) {
      if (trigger.parentElement !== end) end.prepend(trigger);
      trigger.classList.remove("tafskin-trigger--floating");
    } else if (!trigger.isConnected) {
      trigger.classList.add("tafskin-trigger--floating");
      document.body.append(trigger);
    }
  };
  place_();
  /* Vue can re-render the header after boot; put the button back if it goes. */
  new MutationObserver(() => { if (!trigger.isConnected) place_(); }).observe(document.body, { childList: true, subtree: true });
}

function boot() {
  if (!loggedIn()) {
    let saved = null;
    try { saved = localStorage.getItem(MODE_KEY); } catch { /* optional */ }
    if (saved === "light" || saved === "dark") applyModeAttributes(saved);
  }
  mountTrigger();
  settingsMount = document.getElementById("tafskin-settings");
  if (settingsMount) {
    settingsMount.classList.add("tafskin-settings");
    bindControls(settingsMount);
    settingsMount.innerHTML = settingsHtml();
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", rerender);
}

if (!window.__tafskin) {
  window.__tafskin = true;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
}
