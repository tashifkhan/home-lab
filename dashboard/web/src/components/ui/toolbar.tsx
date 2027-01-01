import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

export function Toolbar({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="toolbar"
      data-slot="toolbar"
      className={cn(
        "flex min-h-14 flex-wrap items-center gap-2 rounded-[var(--shape-full)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-3 py-2",
        className,
      )}
      {...props}
    />
  )
}

export function FloatingToolbar({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="toolbar"
      data-slot="floating-toolbar"
      className={cn(
        "flex min-h-16 items-center gap-2 rounded-[var(--shape-xl)] bg-[var(--md-surface-container-high)] px-3 py-2 shadow-[var(--m3-elevation-3)]",
        className,
      )}
      {...props}
    />
  )
}
