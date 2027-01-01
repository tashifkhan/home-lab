import type { ButtonHTMLAttributes, ReactNode } from "react"
import { CheckIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type ChipVariant = "assist" | "filter" | "input" | "suggestion"

export function Chip({
  variant = "assist",
  selected = false,
  icon,
  trailing,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ChipVariant
  selected?: boolean
  icon?: ReactNode
  trailing?: ReactNode
}) {
  const isFilter = variant === "filter"
  return (
    <button
      type="button"
      data-slot="chip"
      data-variant={variant}
      aria-pressed={isFilter ? selected : undefined}
      className={cn(
        "m3-state inline-flex h-8 shrink-0 items-center gap-1.5 border px-3 text-[0.8125rem] font-semibold whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:rounded-[var(--shape-xs)] [&_svg]:size-4 [&_svg]:shrink-0",
        "rounded-[var(--shape-sm)]",
        selected
          ? "border-transparent bg-secondary text-secondary-foreground"
          : "border-[var(--md-outline-variant)] bg-transparent text-[var(--md-on-surface-variant)]",
        variant === "suggestion" && !selected && "bg-[var(--md-surface-container-low)]",
        variant === "input" && "bg-transparent",
        className,
      )}
      {...props}
    >
      {isFilter && selected ? <CheckIcon className="size-4" /> : icon}
      <span>{children}</span>
      {trailing}
    </button>
  )
}
