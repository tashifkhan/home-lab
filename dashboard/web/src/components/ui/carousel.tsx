import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Carousel({
  children,
  className,
  ariaLabel,
}: {
  children: ReactNode
  className?: string
  ariaLabel?: string
}) {
  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      data-slot="carousel"
      className={cn(
        "no-scrollbar -mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-1 py-2 [scroll-padding-inline:4px]",
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CarouselItem({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div data-slot="carousel-item" className={cn("shrink-0 snap-center snap-always", className)}>
      {children}
    </div>
  )
}
