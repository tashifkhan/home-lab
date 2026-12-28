export const MODES = ["system", "light", "dark"] as const
export type Mode = (typeof MODES)[number]

export const THEMES = [
  { id: "amber", label: "Amber", description: "Original warm dark" },
  { id: "blue", label: "Blue", description: "Clear daylight blue" },
  { id: "teal", label: "Teal", description: "Cool ocean teal" },
  { id: "green", label: "Green", description: "Natural leaf green" },
  { id: "violet", label: "Violet", description: "Baseline Material purple" },
  { id: "rose", label: "Rose", description: "Warm dusty rose" },
  { id: "red", label: "Red", description: "Bold signal red" },
] as const
export type ThemeId = (typeof THEMES)[number]["id"]

export const SHAPES = [
  { id: "soft", label: "Soft", description: "Expressive rounded" },
  { id: "rounded", label: "Standard", description: "Material 3 baseline" },
  { id: "expressive", label: "Playful", description: "Large pillowy corners" },
  { id: "sharp", label: "Sharp", description: "Square and compact" },
] as const
export type ShapeId = (typeof SHAPES)[number]["id"]

export const MOTIONS = ["full", "reduce"] as const
export type MotionPref = (typeof MOTIONS)[number]

const THEME_KEY = "arr-md-theme"
const MODE_KEY = "arr-md-mode"
const SHAPE_KEY = "arr-md-shape"
const SCALE_KEY = "arr-md-shape-scale"
const MOTION_KEY = "arr-md-motion"

export const THEME_IDS = THEMES.map((t) => t.id) as string[]
export const SHAPE_IDS = SHAPES.map((s) => s.id) as string[]

export function readTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (THEME_IDS.includes(saved ?? "")) return saved as ThemeId
  } catch {}
  return "amber"
}
export function readMode(): Mode {
  try {
    const saved = localStorage.getItem(MODE_KEY)
    if (saved === "light" || saved === "dark" || saved === "system") return saved
  } catch {}
  return "system"
}
export function readShape(): ShapeId {
  try {
    const saved = localStorage.getItem(SHAPE_KEY)
    if (SHAPE_IDS.includes(saved ?? "")) return saved as ShapeId
  } catch {}
  return "soft"
}
export function readShapeScale(): number {
  try {
    const value = Number(localStorage.getItem(SCALE_KEY))
    if (Number.isFinite(value) && value >= 0.5 && value <= 1.5) return value
  } catch {}
  return 1
}
export function readMotion(): MotionPref {
  try {
    return localStorage.getItem(MOTION_KEY) === "reduce" ? "reduce" : "full"
  } catch {}
  return "full"
}

export function resolveMode(mode: Mode): "light" | "dark" {
  if (mode === "light" || mode === "dark") return mode
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

export function applyAppearance(options?: {
  theme?: ThemeId
  mode?: Mode
  shape?: ShapeId
  shapeScale?: number
  motion?: MotionPref
  persist?: boolean
}) {
  const root = document.documentElement
  const theme = options?.theme ?? readTheme()
  const mode = options?.mode ?? readMode()
  const shape = options?.shape ?? readShape()
  const scale = options?.shapeScale ?? readShapeScale()
  const motion = options?.motion ?? readMotion()
  const resolved = resolveMode(mode)

  root.dataset.theme = resolved
  root.dataset.themePref = mode
  root.dataset.mdTheme = theme
  root.dataset.mdShape = shape
  root.dataset.mdMotion = motion
  root.style.setProperty("--shape-scale", String(scale))

  if (options?.persist) {
    try {
      if (options.theme) localStorage.setItem(THEME_KEY, theme)
      if (options.mode) localStorage.setItem(MODE_KEY, mode)
      if (options.shape) localStorage.setItem(SHAPE_KEY, shape)
      if (options.shapeScale != null) localStorage.setItem(SCALE_KEY, String(scale))
      if (options.motion) localStorage.setItem(MOTION_KEY, motion)
    } catch {}
  }
}

export function syncThemeColor() {
  const apply = () => {
    const meta = document.querySelector('meta[name="theme-color"]')
    if (!meta) return
    const color = getComputedStyle(document.body).backgroundColor
    if (color) meta.setAttribute("content", color)
  }
  requestAnimationFrame(apply)
  window.setTimeout(apply, 60)
}

export function applyColorTheme(theme: ThemeId) {
  applyAppearance({ theme, persist: true })
  syncThemeColor()
  window.dispatchEvent(new Event("appearance-change"))
}
export function applyColorMode(mode: Mode) {
  applyAppearance({ mode, persist: true })
  syncThemeColor()
  window.dispatchEvent(new Event("appearance-change"))
}
export function applyShape(shape: ShapeId) {
  applyAppearance({ shape, persist: true })
  window.dispatchEvent(new Event("appearance-change"))
}
export function applyShapeScale(shapeScale: number) {
  applyAppearance({ shapeScale, persist: true })
  window.dispatchEvent(new Event("appearance-change"))
}
export function applyMotion(motion: MotionPref) {
  applyAppearance({ motion, persist: true })
  window.dispatchEvent(new Event("appearance-change"))
}

export const BOOT = `(function(){try{var r=document.documentElement;var themes=${JSON.stringify(
  THEME_IDS,
)};var shapes=${JSON.stringify(SHAPE_IDS)};var t=localStorage.getItem("${THEME_KEY}")||"amber";if(themes.indexOf(t)<0)t="amber";var m=localStorage.getItem("${MODE_KEY}")||"system";if(m!=="light"&&m!=="dark"&&m!=="system")m="system";var s=localStorage.getItem("${SHAPE_KEY}")||"soft";if(shapes.indexOf(s)<0)s="soft";var sc=Number(localStorage.getItem("${SCALE_KEY}"));if(!(sc>=0.5&&sc<=1.5))sc=1;var mo=localStorage.getItem("${MOTION_KEY}")==="reduce"?"reduce":"full";var resolved=m==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):m;r.dataset.theme=resolved;r.dataset.themePref=m;r.dataset.mdTheme=t;r.dataset.mdShape=s;r.dataset.mdMotion=mo;r.style.setProperty("--shape-scale",String(sc));}catch(e){document.documentElement.dataset.theme="dark";document.documentElement.dataset.mdTheme="amber";document.documentElement.dataset.mdShape="soft";}})();`
