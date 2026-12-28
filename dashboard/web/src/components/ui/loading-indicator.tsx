import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type LoaderSize = "sm" | "md" | "lg" | "xl"

const loaderSizes: Record<LoaderSize, string> = {
  sm: "size-8 [&_.m3-loader__shape]:size-6",
  md: "size-12 [&_.m3-loader__shape]:size-9",
  lg: "size-[68px] [&_.m3-loader__shape]:size-[50px]",
  xl: "size-[84px] [&_.m3-loader__shape]:size-[60px]",
}

export function LoadingIndicator({
  size = "md",
  contained = true,
  label = "Loading",
  className,
}: {
  size?: LoaderSize
  contained?: boolean
  label?: string
  className?: string
}) {
  return (
    <span
      role="progressbar"
      aria-label={label}
      data-slot="loading-indicator"
      className={cn(
        "m3-loader inline-grid shrink-0 place-items-center",
        contained && "m3-loader--contained rounded-full bg-primary-container",
        loaderSizes[size],
        className,
      )}
    >
      <span className="m3-loader__shape block bg-primary" />
    </span>
  )
}

export function MiniLoader({ className }: { className?: string }) {
  return (
    <span className={cn("m3-mini-loader", className)} aria-hidden="true">
      <span className="m3-loader__shape" />
    </span>
  )
}

export function LinearProgress({
  indeterminate = true,
  value,
  className,
}: {
  indeterminate?: boolean
  value?: number
  className?: string
}) {
  if (indeterminate) {
    return <div className={cn("m3-linear-progress w-full", className)} aria-hidden="true" />
  }
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value ?? 0)}
      className={cn("h-1 w-full overflow-hidden rounded-full bg-[var(--md-surface-container-highest)]", className)}
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-300"
        style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }}
      />
    </div>
  )
}

export function LoadingState({
  title,
  subtitle,
  className,
}: {
  title: string
  subtitle?: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-[280px] flex-col items-center justify-center gap-4 px-4 py-[clamp(40px,10vh,104px)] text-center",
        className,
      )}
    >
      <LoadingIndicator size="lg" label={title} />
      <div className="flex flex-col items-center gap-1">
        <div className="text-[1.15rem] font-semibold tracking-[-0.015em] text-[var(--md-on-surface)]">{title}</div>
        {subtitle ? (
          <div className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground">{subtitle}</div>
        ) : null}
      </div>
      <LinearProgress className="max-w-[180px]" />
    </div>
  )
}

export function LoadingScreen({ label = "Loading", children }: { label?: string; children?: ReactNode }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="fixed inset-0 z-[95] grid place-items-center bg-background px-4 py-6 text-foreground"
    >
      <div className="flex flex-col items-center gap-[18px] text-center">
        <LoadingIndicator size="xl" label={label} />
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-[-0.01em] text-muted-foreground">
          <img src="/static/icons/icon-192x192.png?v=3" alt="" width={26} height={26} className="size-[26px] rounded-full object-cover" />
          <span>arr.tashif.codes</span>
        </div>
        <p className="text-[0.8rem] text-muted-foreground">{children ?? label}</p>
      </div>
    </div>
  )
}
