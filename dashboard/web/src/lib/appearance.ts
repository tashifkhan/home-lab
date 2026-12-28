import { useEffect, useState } from "react"
import {
  applyColorMode,
  applyColorTheme,
  applyMotion,
  applyShape,
  applyShapeScale,
  readMode,
  readMotion,
  readShape,
  readShapeScale,
  readTheme,
  resolveMode,
  type Mode,
  type MotionPref,
  type ShapeId,
  type ThemeId,
} from "@/lib/theme"

export function useAppearance() {
  const [theme, setThemeState] = useState<ThemeId>("amber")
  const [mode, setModeState] = useState<Mode>("system")
  const [shape, setShapeState] = useState<ShapeId>("soft")
  const [shapeScale, setShapeScaleState] = useState(1)
  const [motion, setMotionState] = useState<MotionPref>("full")

  useEffect(() => {
    const sync = () => {
      setThemeState(readTheme())
      setModeState(readMode())
      setShapeState(readShape())
      setShapeScaleState(readShapeScale())
      setMotionState(readMotion())
    }
    sync()
    const media = matchMedia("(prefers-color-scheme: dark)")
    const onScheme = () => {
      if (readMode() === "system") {
        const root = document.documentElement
        root.dataset.theme = resolveMode("system")
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith("arr-md-")) sync()
    }
    const onCustom = () => sync()
    media.addEventListener("change", onScheme)
    window.addEventListener("storage", onStorage)
    window.addEventListener("appearance-change", onCustom)
    return () => {
      media.removeEventListener("change", onScheme)
      window.removeEventListener("storage", onStorage)
      window.removeEventListener("appearance-change", onCustom)
    }
  }, [])

  return {
    theme,
    mode,
    shape,
    shapeScale,
    motion,
    setTheme: (next: ThemeId) => {
      setThemeState(next)
      applyColorTheme(next)
    },
    setMode: (next: Mode) => {
      setModeState(next)
      applyColorMode(next)
    },
    setShape: (next: ShapeId) => {
      setShapeState(next)
      applyShape(next)
    },
    setShapeScale: (next: number) => {
      setShapeScaleState(next)
      applyShapeScale(next)
    },
    setMotion: (next: MotionPref) => {
      setMotionState(next)
      applyMotion(next)
    },
  }
}
