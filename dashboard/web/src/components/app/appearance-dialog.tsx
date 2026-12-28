import { setHapticsEnabled, useHapticsEnabled } from "@/lib/haptics"
import { Link } from "@tanstack/react-router"
import {
  CheckIcon,
  ContrastIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  PanelBottomIcon,
  ShapesIcon,
  SparklesIcon,
  SunIcon,
  TypeIcon,
  VibrateIcon,
  WavesIcon,
} from "lucide-react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { SegmentedButton } from "@/components/ui/segmented-button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { useAppearance } from "@/lib/appearance"
import { SHAPES, THEMES, type Mode, type ShapeId } from "@/lib/theme"
import { cn } from "@/lib/utils"

const SHAPE_PREVIEW: Record<ShapeId, { card: number; button: number; field: number }> = {
  soft: { card: 24, button: 999, field: 12 },
  rounded: { card: 16, button: 999, field: 8 },
  expressive: { card: 36, button: 999, field: 20 },
  sharp: { card: 8, button: 6, field: 4 },
}

export function AppearanceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const haptics = useHapticsEnabled()
  const {
    theme,
    mode,
    shape,
    shapeScale,
    motion,
    navFloating,
    navLabels,
    navFrosted,
    amoled,
    setTheme,
    setMode,
    setShape,
    setShapeScale,
    setMotion,
    setNavFloating,
    setNavLabels,
    setNavFrosted,
    setAmoled,
  } = useAppearance()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="m3-picker-dialog"
        aria-describedby={undefined}
      >
        <div className="m3-picker-scroll">
          <header className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="m3-display text-[1.5rem] leading-tight">Appearance</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-muted-foreground">
                Color theme, shade, mode and shape.
              </DialogDescription>
            </div>
            <DialogClose
              render={
                <Button variant="text" size="icon" aria-label="Close appearance" className="-mr-2 -mt-2" />
              }
            >
              <span className="text-xl leading-none" aria-hidden="true">
                ×
              </span>
            </DialogClose>
          </header>

          <section className="mt-5" aria-labelledby="appearance-mode-label">
            <div id="appearance-mode-label" className="m3-section-label">
              Mode
            </div>
            <SegmentedButton<Mode>
              ariaLabel="Color mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: "system", label: "System", icon: <MonitorIcon /> },
                { value: "light", label: "Light", icon: <SunIcon /> },
                { value: "dark", label: "Dark", icon: <MoonIcon /> },
              ]}
            />
            <div className="mt-3 flex items-center justify-between gap-4 rounded-[var(--shape-lg)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ContrastIcon className="size-4 text-muted-foreground" />
                  AMOLED dark
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  True-black surfaces in Dark mode, or when System is dark.
                </div>
              </div>
              <Switch checked={amoled} onCheckedChange={setAmoled} aria-label="AMOLED dark" />
            </div>
          </section>

          <section className="mt-5" aria-labelledby="appearance-theme-label">
            <div id="appearance-theme-label" className="m3-section-label">
              Color theme
            </div>
            <div
              role="group"
              aria-label="Color theme"
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
            >
              {THEMES.map((item) => {
                const active = theme === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-md-theme-set={item.id}
                    aria-pressed={active}
                    aria-label={`${item.label} theme`}
                    onClick={() => setTheme(item.id)}
                    className={cn(
                      "m3-state flex min-w-0 flex-col gap-2 rounded-[var(--shape-lg)] border bg-[var(--md-surface-container-low)] p-2 text-left text-[var(--md-on-surface)] transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:rounded-[var(--shape-md)]",
                      active
                        ? "border-primary shadow-[inset_0_0_0_1px_var(--md-primary)]"
                        : "border-[var(--md-outline-variant)] hover:bg-[var(--md-surface-container)]",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-14 grid-cols-[1.25fr_repeat(4,1fr)] overflow-hidden rounded-[var(--shape-md)] border border-[var(--md-outline-variant)]/60"
                    >
                      <i style={{ background: "var(--sw-1)" }} />
                      <i style={{ background: "var(--sw-2)" }} />
                      <i style={{ background: "var(--sw-3)" }} />
                      <i style={{ background: "var(--sw-4)" }} />
                      <i style={{ background: "var(--sw-5)" }} />
                    </span>
                    <span className="flex items-center justify-between gap-1.5 px-0.5">
                      <span className="truncate text-sm font-semibold">{item.label}</span>
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-all duration-200",
                          active ? "scale-100 opacity-100" : "scale-50 opacity-0",
                        )}
                      >
                        <CheckIcon className="size-3.5" />
                      </span>
                    </span>
                    <span className="block px-0.5 pb-0.5 text-[0.68rem] leading-tight text-muted-foreground">
                      {item.description}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="mt-5" aria-labelledby="appearance-shape-label">
            <div id="appearance-shape-label" className="m3-section-label">
              Shape
            </div>
            <div role="group" aria-label="Shape style" className="grid grid-cols-2 gap-2.5">
              {SHAPES.map((item) => {
                const active = shape === item.id
                const preview = SHAPE_PREVIEW[item.id]
                const cardRadius = preview.card * shapeScale
                const buttonRadius = preview.button === 999 ? 999 : preview.button * shapeScale
                const fieldRadius = preview.field * shapeScale
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setShape(item.id)}
                    className={cn(
                      "m3-state flex min-w-0 flex-col gap-2 rounded-[var(--shape-lg)] border p-2 text-left transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:rounded-[var(--shape-md)]",
                      active
                        ? "border-primary bg-[var(--md-surface-container)] shadow-[inset_0_0_0_1px_var(--md-primary)]"
                        : "border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)]",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-14 items-center justify-center gap-2 bg-[var(--md-surface-container)]"
                      style={{ borderRadius: cardRadius }}
                    >
                      <span className="flex flex-col gap-1.5">
                        <span
                          className="block h-2.5 w-10 bg-primary"
                          style={{ borderRadius: buttonRadius }}
                        />
                        <span
                          className="block h-2 w-16 border border-[var(--md-outline)]"
                          style={{ borderRadius: fieldRadius }}
                        />
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-1.5 px-0.5">
                      <span className="truncate text-sm font-semibold">{item.label}</span>
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-all duration-200",
                          active ? "scale-100 opacity-100" : "scale-50 opacity-0",
                        )}
                      >
                        <CheckIcon className="size-3.5" />
                      </span>
                    </span>
                    <span className="block px-0.5 pb-0.5 text-[0.68rem] leading-tight text-muted-foreground">
                      {item.description}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 rounded-[var(--shape-lg)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="shape-scale" className="flex items-center gap-2 text-sm font-semibold">
                  <ShapesIcon className="size-4 text-muted-foreground" />
                  Corner scale
                </label>
                <span className="rounded-full bg-secondary px-2.5 py-1 font-mono text-xs text-secondary-foreground">
                  {Math.round(shapeScale * 100)}%
                </span>
              </div>
              <Slider
                id="shape-scale"
                min={0.5}
                max={1.5}
                step={0.05}
                value={[shapeScale]}
                onValueChange={(value) => {
                  const next = Array.isArray(value) ? value[0] : value
                  if (typeof next === "number") setShapeScale(Math.round(next * 100) / 100)
                }}
                className="mt-3"
              />
              <div className="mt-1 flex justify-between text-[0.68rem] text-muted-foreground">
                <span>Square</span>
                <button
                  type="button"
                  className="font-semibold text-primary underline-offset-2 hover:underline"
                  onClick={() => setShapeScale(1)}
                >
                  Reset
                </button>
                <span>Round</span>
              </div>
            </div>
          </section>

          <section className="mt-5" aria-labelledby="appearance-nav-label">
            <div id="appearance-nav-label" className="m3-section-label">
              Navigation bar
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-4 rounded-[var(--shape-lg)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <PanelBottomIcon className="size-4 text-muted-foreground" />
                    Floating navbar
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    Pill-shaped bar that floats over the page content.
                  </div>
                </div>
                <Switch checked={navFloating} onCheckedChange={setNavFloating} aria-label="Floating navbar" />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-[var(--shape-lg)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <TypeIcon className="size-4 text-muted-foreground" />
                    Tab titles
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    A title under every tab. Off, only the active tab shows its label.
                  </div>
                </div>
                <Switch checked={navLabels} onCheckedChange={setNavLabels} aria-label="Tab titles" />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-[var(--shape-lg)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <SparklesIcon className="size-4 text-muted-foreground" />
                    Frosted glass
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    Blurs and tints what scrolls behind the bar.
                  </div>
                </div>
                <Switch checked={navFrosted} onCheckedChange={setNavFrosted} aria-label="Frosted glass" />
              </div>
            </div>
          </section>

          <section className="mt-4">
            <div className="flex items-center justify-between gap-4 rounded-[var(--shape-lg)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <WavesIcon className="size-4 text-muted-foreground" />
                  Reduce motion
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Turn off expressive shape and transition animations.
                </div>
              </div>
              <Switch
                checked={motion === "reduce"}
                onCheckedChange={(checked) => setMotion(checked ? "reduce" : "full")}
                aria-label="Reduce motion"
              />
            </div>
          </section>

          <section className="mt-3 flex items-center justify-between gap-4 rounded-[var(--shape-lg)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 py-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <VibrateIcon className="size-4 text-muted-foreground" />
                Haptic feedback
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Feel taps and tab changes on supported devices.
              </div>
            </div>
            <Switch data-haptic="off" checked={haptics} onCheckedChange={setHapticsEnabled} aria-label="Haptic feedback" />
          </section>

          <footer className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="text"
              size="sm"
              render={<Link to="/components" />}
              onClick={() => onOpenChange(false)}
            >
              <PaletteIcon className="size-4" />
              Material component gallery
            </Button>
            <Button variant="tonal" size="sm" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  )
}
