import { useSyncExternalStore } from "react"
import { WebHaptics } from "web-haptics"

// Match tashif.codes. Full intensity keeps each pulse to a single beat.
const durations = { selection: 4, light: 6, medium: 8, success: 8, error: 10 }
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
  if (value) pulse("medium")
  else cancel()
}

export function pulse(kind: Kind = "light") {
  if (typeof document === "undefined" || document.hidden || !enabled()) return
  const now = performance.now()
  if (now < nextPulse) return
  nextPulse = now + (kind === "success" || kind === "error" ? 180 : 100)
  try {
    engine ??= new WebHaptics({ debug: false, showSwitch: false })
    void engine.trigger([{ duration: durations[kind], intensity: 1 }]).catch(() => {})
  } catch { /* Feedback is optional on unsupported browsers. */ }
}

function onClick(event: MouseEvent) {
  if (!event.isTrusted || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (!(event.target instanceof Element)) return
  const control = event.target.closest(
    'a[href],button,summary,[role="button"],[role="tab"],[role="option"],[role="menuitem"],[role="switch"],[role="checkbox"],[role="radio"]',
  )
  if (!control || control.closest('[disabled],[aria-disabled="true"],[inert],[data-haptic="off"]')) return
  if (control.matches('[aria-current="page"],[aria-selected="true"],[role="radio"][aria-checked="true"]')) return
  const selection = control.matches(
    'nav a,summary,[role="tab"],[role="option"],[role="switch"],[role="checkbox"],[role="radio"],[aria-pressed],[aria-expanded]',
  )
  pulse(selection ? "selection" : "light")
}

export function installHaptics() {
  const onVisibility = () => { if (document.hidden) cancel() }
  document.addEventListener("click", onClick, true)
  document.addEventListener("visibilitychange", onVisibility)
  return () => {
    document.removeEventListener("click", onClick, true)
    document.removeEventListener("visibilitychange", onVisibility)
    engine?.destroy()
    engine = undefined
    nextPulse = 0
  }
}
