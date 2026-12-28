import { useEffect, useLayoutEffect, useRef } from "react"
import { Link } from "@tanstack/react-router"
import { NAV, isActiveNav, type NavMotion } from "@/lib/nav"
import { cn } from "@/lib/utils"

interface PressState {
  pointerId: number
  rect: DOMRect
}

function spawnRipple(surface: HTMLDivElement, x: number, y: number, rect: DOMRect) {
  const size = Math.max(rect.width, rect.height) * 1.6
  const ripple = document.createElement("span")
  ripple.className = "m3-nav-ripple"
  ripple.style.width = `${size}px`
  ripple.style.height = `${size}px`
  ripple.style.left = `${x}px`
  ripple.style.top = `${y}px`
  surface.appendChild(ripple)
  const remove = () => ripple.remove()
  ripple.addEventListener("animationend", remove, { once: true })
  window.setTimeout(remove, 650)
}

function motionOff() {
  return (
    document.documentElement.dataset.mdMotion === "reduce" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

function playMotion(link: HTMLAnchorElement, motion: NavMotion) {
  if (motion === "none" || motionOff()) return
  const icon = link.querySelector<HTMLElement>(".m3-nav-icon")
  if (!icon) return
  const cls = `m3-nav-motion--${motion}`
  icon.classList.remove(cls)
  void icon.offsetWidth
  icon.classList.add(cls)
  const remove = () => icon.classList.remove(cls)
  icon.addEventListener("animationend", remove, { once: true })
  window.setTimeout(remove, 700)
}

export function MobileNav({
  pathname,
  warm,
}: {
  pathname: string
  warm: (href: string) => void
}) {
  const surfaceRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const itemsRef = useRef<(HTMLAnchorElement | null)[]>([])
  const lastIndexRef = useRef(0)
  const measuredRef = useRef(false)
  const pressRef = useRef<PressState | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const activeIndex = Math.max(
    0,
    NAV.findIndex((item) => isActiveNav(pathname, item.href)),
  )

  function measure(instant: boolean) {
    const surface = surfaceRef.current
    const pill = pillRef.current
    const item = itemsRef.current[activeIndex]
    if (!surface || !pill || !item) return
    const sr = surface.getBoundingClientRect()
    const ir = item.getBoundingClientRect()
    const dir =
      activeIndex > lastIndexRef.current
        ? "right"
        : activeIndex < lastIndexRef.current
          ? "left"
          : pill.dataset.dir || "right"
    lastIndexRef.current = activeIndex
    if (instant) pill.style.transition = "none"
    pill.dataset.dir = dir
    pill.style.left = `${ir.left - sr.left}px`
    pill.style.right = `${sr.right - ir.right}px`
    pill.style.opacity = "1"
    if (instant) {
      void pill.offsetWidth
      pill.style.transition = ""
    }
  }

  useLayoutEffect(() => {
    if (!measuredRef.current) {
      measuredRef.current = true
      measure(true)
    } else {
      measure(false)
    }
  }, [activeIndex])

  useEffect(() => {
    const surface = surfaceRef.current
    if (!surface) return
    const observer = new ResizeObserver(() => measure(false))
    observer.observe(surface)
    const onResize = () => measure(true)
    window.addEventListener("resize", onResize)
    if (document.fonts?.ready) void document.fonts.ready.then(onResize).catch(() => {})
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", onResize)
    }
  }, [activeIndex])

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
    }
  }, [])

  function applyPress(x: number, y: number) {
    const surface = surfaceRef.current
    const press = pressRef.current
    if (!surface || !press) return
    const { rect } = press
    const dx = Math.max(-1, Math.min(1, (x - (rect.left + rect.width / 2)) / (rect.width / 2 || 1)))
    const dy = Math.max(-1, Math.min(1, (y - (rect.top + rect.height / 2)) / (rect.height / 2 || 1)))
    const labelsOn = document.documentElement.dataset.mdNavLabels !== "off"
    const maxStretch = labelsOn ? 0.03 : 0.06
    const pressedScale = labelsOn ? 0.975 : 0.95
    const stretchX = 1 + maxStretch * Math.abs(dx) - 0.03 * Math.abs(dy)
    const stretchY = 1 + maxStretch * 1.06 * Math.abs(dy) - 0.03 * Math.abs(dx)
    surface.style.transformOrigin = `${50 - 30 * dx}% ${50 - 30 * dy}%`
    surface.style.transform = `translate(${dx * 1.8}px, ${dy * 1.8}px) scale(${pressedScale * stretchX}, ${pressedScale * stretchY})`
    surface.style.setProperty("--nav-gx", `${((x - rect.left) / rect.width) * 100}%`)
    surface.style.setProperty("--nav-gy", `${((y - rect.top) / rect.height) * 100}%`)
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return
    const surface = surfaceRef.current
    if (!surface) return
    const rect = surface.getBoundingClientRect()
    if (motionOff()) return
    if (document.documentElement.dataset.mdNavFloating === "off") {
      spawnRipple(surface, event.clientX - rect.left, event.clientY - rect.top, rect)
      return
    }
    cleanupRef.current?.()
    pressRef.current = { pointerId: event.pointerId, rect }
    surface.classList.add("is-pressed")
    surface.style.transition = "transform 90ms cubic-bezier(0.25, 0.8, 0.25, 1)"
    applyPress(event.clientX, event.clientY)
    spawnRipple(surface, event.clientX - rect.left, event.clientY - rect.top, rect)

    const move = (ev: PointerEvent) => {
      if (!pressRef.current || ev.pointerId !== pressRef.current.pointerId) return
      applyPress(ev.clientX, ev.clientY)
    }
    const end = (ev: PointerEvent) => {
      if (!pressRef.current || ev.pointerId !== pressRef.current.pointerId) return
      cleanupRef.current?.()
      cleanupRef.current = null
    }
    cleanupRef.current = () => {
      pressRef.current = null
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", end)
      window.removeEventListener("pointercancel", end)
      surface.classList.remove("is-pressed")
      surface.style.transition =
        "transform 520ms cubic-bezier(0.34, 1.56, 0.64, 1)"
      surface.style.transform = "none"
      surface.style.transformOrigin = ""
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", end)
    window.addEventListener("pointercancel", end)
  }

  return (
    <nav aria-label="Primary" className="m3-bottom-nav md:hidden">
      <div ref={surfaceRef} className="m3-nav-surface" onPointerDown={onPointerDown}>
        <span ref={pillRef} className="m3-nav-indicator" aria-hidden="true" data-dir="right" />
        {NAV.map((item, index) => {
          const active = index === activeIndex
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              ref={(node) => {
                itemsRef.current[index] = node
              }}
              to={item.href}
              aria-current={active ? "page" : undefined}
              onPointerEnter={() => warm(item.href)}
              onFocus={() => warm(item.href)}
              onPointerDown={() => warm(item.href)}
              onTouchStart={() => warm(item.href)}
              onClick={(event) => playMotion(event.currentTarget, item.motion)}
              className={cn("m3-nav-item", active && "is-active")}
            >
              <span className="m3-nav-icon">
                <Icon className="size-[22px]" />
              </span>
              <span className="m3-nav-label">
                <span>{item.short}</span>
              </span>
            </Link>
          )
        })}
        <span className="m3-nav-glow" aria-hidden="true" />
      </div>
    </nav>
  )
}
