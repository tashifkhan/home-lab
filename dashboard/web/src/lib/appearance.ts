import { useEffect, useState } from "react"
import {
  applyAmoled,
  applyColorMode,
  applyColorTheme,
  applyMotion,
  applyNavFloating,
  applyNavFrosted,
  applyNavLabels,
  applyShape,
  applyShapeScale,
  readAmoled,
  readMode,
  readMotion,
  readNavFloating,
  readNavFrosted,
  readNavLabels,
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
  const [theme, setThemeState] = useState<ThemeId>(() => readTheme())
  const [mode, setModeState] = useState<Mode>(() => readMode())
  const [shape, setShapeState] = useState<ShapeId>(() => readShape())
  const [shapeScale, setShapeScaleState] = useState(() => readShapeScale())
  const [motion, setMotionState] = useState<MotionPref>(() => readMotion())
  const [navFloating, setNavFloatingState] = useState(() => readNavFloating())
  const [navLabels, setNavLabelsState] = useState(() => readNavLabels())
  const [navFrosted, setNavFrostedState] = useState(() => readNavFrosted())
  const [amoled, setAmoledState] = useState(() => readAmoled())

  useEffect(() => {
    const sync = () => {
      setThemeState(readTheme())
      setModeState(readMode())
      setShapeState(readShape())
      setShapeScaleState(readShapeScale())
      setMotionState(readMotion())
      setNavFloatingState(readNavFloating())
      setNavLabelsState(readNavLabels())
      setNavFrostedState(readNavFrosted())
      setAmoledState(readAmoled())
    }
    sync()
    const media = matchMedia("(prefers-color-scheme: dark)")
    const onScheme = () => {
      if (readMode() === "system") {
        const root = document.documentElement
        root.dataset.theme = resolveMode("system")
        root.dataset.mdAmoled = readAmoled() ? "true" : "off"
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
    navFloating,
    navLabels,
    navFrosted,
    amoled,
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
    setNavFloating: (next: boolean) => {
      setNavFloatingState(next)
      applyNavFloating(next)
    },
    setNavLabels: (next: boolean) => {
      setNavLabelsState(next)
      applyNavLabels(next)
    },
    setNavFrosted: (next: boolean) => {
      setNavFrostedState(next)
      applyNavFrosted(next)
    },
    setAmoled: (next: boolean) => {
      setAmoledState(next)
      applyAmoled(next)
    },
  }
}
