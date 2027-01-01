import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
}

export function SegmentedButton<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = "default",
}: {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
  size?: "default" | "sm"
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      data-slot="segmented-button"
      className={cn(
        "grid w-full gap-1 rounded-[var(--shape-full)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container)] p-1",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "m3-state inline-flex items-center justify-center gap-1.5 rounded-[var(--shape-full)] font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:rounded-[var(--shape-md)] [&_svg]:size-4 [&_svg]:shrink-0",
              size === "sm" ? "h-8 px-2 text-xs" : "h-10 px-3 text-sm",
              options.length > 3 && "gap-1 px-1 text-xs sm:text-[0.8rem] [&_svg]:size-3.5 sm:[&_svg]:size-4",
              active
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.icon}
            <span>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
