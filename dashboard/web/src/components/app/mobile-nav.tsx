import { pulse } from "@/lib/haptics"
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
  const pressRef = useRef<PressState | null>(null)
  const dragged = useRef(false)
  const cleanupRef = useRef<(() => void) | null>(null)
  const activeIndex = Math.max(
    0,
    NAV.findIndex((item) => isActiveNav(pathname, item.href)),
  )

  const previousIndex = useRef(activeIndex)
  useLayoutEffect(() => {
    const surface = surfaceRef.current
    if (surface) surface.dataset.direction = activeIndex > previousIndex.current ? "right" : "left"
    previousIndex.current = activeIndex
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

  function onHover(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || pressRef.current || motionOff()) return
    const surface = event.currentTarget
    const rect = surface.getBoundingClientRect()
    surface.style.setProperty("--nav-gx", `${event.clientX - rect.left}px`)
    surface.style.setProperty("--nav-gy", `${event.clientY - rect.top}px`)
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    cleanupRef.current?.()
    dragged.current = false
    const surface = event.currentTarget
    const rect = surface.getBoundingClientRect()
    const { pointerId, clientX: x, clientY: y } = event
    const animate = !motionOff()
    const elastic = animate && document.documentElement.dataset.mdNavFloating !== "off"
    pressRef.current = { pointerId, rect }
    if (elastic) {
      surface.classList.add("is-pressed")
      applyPress(x, y)
    }
    if (animate) spawnRipple(surface, x - rect.left, y - rect.top, rect)

    const links = Array.from(surface.querySelectorAll<HTMLAnchorElement>("a"))
    let target: HTMLAnchorElement | undefined
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      if (elastic) applyPress(ev.clientX, ev.clientY)
      if (!dragged.current) {
        if (Math.abs(ev.clientX - x) < 10 || Math.abs(ev.clientX - x) < Math.abs(ev.clientY - y)) return
        dragged.current = true
        surface.setPointerCapture(pointerId)
      }
      const next = links.find(link => {
        const box = link.getBoundingClientRect()
        return ev.clientX >= box.left - 2 && ev.clientX <= box.right + 2 &&
          ev.clientY >= rect.top - 18 && ev.clientY <= rect.bottom + 18
      })
      if (next === target) return
      target?.removeAttribute("data-preview")
      target = next
      target?.setAttribute("data-preview", "")
    }
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      if (ev.type === "pointerup" && dragged.current && target) {
        target.click()
      }
    }
    function cleanup() {
      cleanupRef.current = null
      pressRef.current = null
      target?.removeAttribute("data-preview")
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", end)
      window.removeEventListener("pointercancel", end)
      window.removeEventListener("blur", cleanup)
      surface.classList.remove("is-pressed")
      surface.style.transform = ""
      surface.style.transformOrigin = ""
    }
    cleanupRef.current = cleanup
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", end)
    window.addEventListener("pointercancel", end)
    window.addEventListener("blur", cleanup)
  }

  return (
    <nav aria-label="Primary" className="m3-bottom-nav md:hidden">
      <div
        ref={surfaceRef}
        className="m3-nav-surface"
        onPointerDown={onPointerDown}
        onPointerMove={onHover}
        onClickCapture={event => {
          if (dragged.current && event.isTrusted && event.detail > 0) {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
      >
        <span
          className="m3-nav-indicator"
          aria-hidden="true"
          style={{
            left: `calc(var(--nav-inset) + ${activeIndex} * var(--nav-step))`,
            right: `calc(var(--nav-inset) + ${NAV.length - 1 - activeIndex} * var(--nav-step))`,
          }}
        />
        {NAV.map((item, index) => {
          const active = index === activeIndex
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              draggable={false}
              aria-label={item.label}
              activeOptions={{ exact: true }}
              to={item.href}
              aria-current={active ? "page" : undefined}
              onPointerEnter={() => warm(item.href)}
              onFocus={() => warm(item.href)}
              onPointerDown={() => warm(item.href)}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
                if (!active) pulse("selection")
                playMotion(event.currentTarget, item.motion)
              }}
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
