import { useSyncExternalStore } from "react"
import { WebHaptics } from "web-haptics"

// Use one short beat per committed action. Lower intensity can split a beat into multiple vibrations.
const durations = { selection: 4, success: 6, error: 10 }
type Kind = keyof typeof durations
const key = "site-haptics-enabled"
const preferenceChange = "haptics-preference-change"
let fallback: boolean | undefined
let engine: WebHaptics | undefined
let nextPulse = 0

function enabled() {
  if (fallback !== undefined) return fallback
  try {
    const saved = localStorage.getItem(key)
    if (saved !== null) return saved === "true"
  } catch { /* Storage may be unavailable. */ }
  return !matchMedia("(prefers-reduced-motion: reduce)").matches
}

function subscribe(sync: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)")
  media.addEventListener("change", sync)
  window.addEventListener("storage", sync)
  window.addEventListener(preferenceChange, sync)
  return () => {
    media.removeEventListener("change", sync)
    window.removeEventListener("storage", sync)
    window.removeEventListener(preferenceChange, sync)
  }
}

export function useHapticsEnabled() {
  return useSyncExternalStore(subscribe, enabled, () => false)
}

function cancel() {
  nextPulse = 0
  engine?.cancel()
}

export function setHapticsEnabled(value: boolean) {
  try {
    localStorage.setItem(key, String(value))
    fallback = undefined
  } catch {
    fallback = value
  }
  window.dispatchEvent(new Event(preferenceChange))
  if (value) pulse("selection")
  else cancel()
}

export function pulse(kind: Kind) {
  if (typeof document === "undefined" || document.hidden || !enabled()) return
  const now = performance.now()
  if (now < nextPulse) return
  nextPulse = now + (kind === "success" || kind === "error" ? 180 : 100)
  try {
    engine ??= new WebHaptics({ debug: false, showSwitch: false })
    void engine.trigger([{ duration: durations[kind], intensity: 1 }]).catch(() => {})
  } catch { /* Feedback is optional on unsupported browsers. */ }
}

export function installHaptics() {
  const onVisibility = () => { if (document.hidden) cancel() }
  document.addEventListener("visibilitychange", onVisibility)
  return () => {
    document.removeEventListener("visibilitychange", onVisibility)
    engine?.destroy()
    engine = undefined
    nextPulse = 0
  }
}
