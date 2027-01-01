import { pulse } from "@/lib/haptics"
import { useRef } from "react"
import { useRouter } from "@tanstack/react-router"
import { NAV } from "@/lib/nav"

type Swipe = {
  x: number
  y: number
  start: number
  horizontal: boolean
}

// Leave carousels, form controls and the browser's edge gestures alone.
function ownsGesture(target: Element, main: HTMLElement) {
  if (target.closest("input,textarea,select,[contenteditable],[role=slider],[role=dialog],#ledger")) return true
  for (let el: Element | null = target; el && el !== main; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true
  }
  return false
}

export function useTabSwipe(pathname: string) {
  const router = useRouter()
  const index = NAV.findIndex(item => item.href === pathname)
  const gesture = useRef<Swipe | null>(null)

  function reset(main: HTMLElement) {
    gesture.current = null
    main.style.removeProperty("translate")
  }

  return {
    onTouchStart(event: React.TouchEvent<HTMLElement>) {
      reset(event.currentTarget)
      if (index < 0 || event.touches.length !== 1 || window.innerWidth >= 768) return
      const { clientX: x, clientY: y } = event.touches[0]
      if (x < 24 || x > window.innerWidth - 24 || ownsGesture(event.target as Element, event.currentTarget)) return
      gesture.current = { x, y, start: event.timeStamp, horizontal: false }
    },
    onTouchMove(event: React.TouchEvent<HTMLElement>) {
      const swipe = gesture.current
      if (!swipe) return
      const dx = event.touches[0].clientX - swipe.x
      const dy = event.touches[0].clientY - swipe.y
      if (!swipe.horizontal) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return
        if (Math.abs(dx) < Math.abs(dy) * 1.5) return reset(event.currentTarget)
        swipe.horizontal = true
      }
      if (!NAV[index - Math.sign(dx)] || document.documentElement.dataset.mdMotion === "reduce" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches) {
        event.currentTarget.style.removeProperty("translate")
        return
      }
      event.currentTarget.style.translate = `${Math.sign(dx) * Math.min(56, Math.abs(dx) * 0.36)}px`
    },
    onTouchCancel(event: React.TouchEvent<HTMLElement>) {
      reset(event.currentTarget)
    },
    onTouchEnd(event: React.TouchEvent<HTMLElement>) {
      const swipe = gesture.current
      const main = event.currentTarget
      const offset = main.style.translate
      reset(main)
      if (!swipe?.horizontal) return
      const dx = event.changedTouches[0].clientX - swipe.x
      const dy = event.changedTouches[0].clientY - swipe.y
      const distance = Math.abs(dx)
      const fast = distance / Math.max(1, event.timeStamp - swipe.start) > 0.5
      const next = NAV[index - Math.sign(dx)]
      const commit = next && distance > Math.abs(dy) * 1.5 && distance >= (fast ? 36 : 72)
      if (commit) {
        pulse("selection")
        void router.navigate({ to: next.href })
      }
      if (offset) {
        main.animate([{ translate: commit ? `${-Math.sign(dx) * 32}px` : offset }, { translate: "0px" }],
          { duration: 220, easing: "cubic-bezier(.2,.9,.2,1)" })
      }
    },
  }
}
