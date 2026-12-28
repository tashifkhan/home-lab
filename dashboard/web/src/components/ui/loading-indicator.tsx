import { cn } from "@/lib/utils"

type LoaderSize = "sm" | "md" | "lg" | "xl"

const loaderSizes: Record<LoaderSize, string> = {
  sm: "size-6",
  md: "size-9",
  lg: "size-14",
  xl: "size-16",
}

export function LoadingIndicator({
  size = "md",
  label = "Loading",
  className,
}: {
  size?: LoaderSize
  label?: string
  className?: string
}) {
  return (
    <span
      role="progressbar"
      aria-label={label}
      data-slot="loading-indicator"
      className={cn(
        "m3-loader__shape block shrink-0 bg-primary",
        loaderSizes[size],
        className,
      )}
    />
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

export function PageLoading({
  label = "Loading",
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "grid min-h-[calc(100dvh-var(--appbar-h)-var(--navbar-h)-150px)] place-items-center px-4 md:min-h-[calc(100dvh-180px)]",
        className,
      )}
    >
      <div className="flex flex-col items-center gap-5">
        <LoadingIndicator size="lg" label={label} />
        <LinearProgress className="w-16 opacity-70" />
      </div>
    </div>
  )
}
