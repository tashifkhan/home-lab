import type { ButtonHTMLAttributes, ReactNode } from "react"
import { PlusIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { MiniLoader } from "@/components/ui/loading-indicator"

export function Fab({
  icon,
  label,
  busy = false,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: ReactNode
  label: string
  busy?: boolean
}) {
  return (
    <button
      type="button"
      data-slot="fab"
      aria-label={label}
      aria-busy={busy || undefined}
      className={cn(
        "m3-state fixed right-4 bottom-[calc(var(--navbar-h)+var(--safe-bottom)+16px)] z-45 grid size-14 place-items-center rounded-[var(--shape-lg)] bg-primary-container text-on-primary-container shadow-[0_1px_3px_rgb(0_0_0/0.3),0_4px_8px_3px_rgb(0_0_0/0.15)] transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:rounded-[var(--shape-xl)] active:scale-95 disabled:opacity-70 md:right-6 md:bottom-6 [&_svg]:size-6",
        className,
      )}
      {...props}
    >
      {busy ? <MiniLoader className="size-7 [&_.m3-loader__shape]:size-6" /> : icon}
    </button>
  )
}

export function ExtendedFab({
  icon,
  children,
  busy = false,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: ReactNode
  children: ReactNode
  busy?: boolean
}) {
  return (
    <button
      type="button"
      data-slot="extended-fab"
      aria-busy={busy || undefined}
      className={cn(
        "m3-state inline-flex h-14 shrink-0 items-center gap-3 rounded-[var(--shape-lg)] bg-primary-container px-5 text-sm font-semibold text-on-primary-container shadow-[0_1px_3px_rgb(0_0_0/0.3),0_4px_8px_3px_rgb(0_0_0/0.15)] transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:rounded-[var(--shape-xl)] active:scale-[0.98] disabled:opacity-70 [&_svg]:size-6",
        className,
      )}
      {...props}
    >
      {busy ? <MiniLoader className="size-6 [&_.m3-loader__shape]:size-5" /> : icon}
      <span>{children}</span>
    </button>
  )
}

export function FabMenu({
  open,
  actions,
  className,
}: {
  open: boolean
  actions: { label: string; icon: ReactNode; onClick: () => void }[]
  className?: string
}) {
  return (
    <div className={cn("fixed right-4 bottom-[calc(var(--navbar-h)+var(--safe-bottom)+86px)] z-44 flex flex-col items-end gap-3 md:right-6 md:bottom-24", className)}>
      {actions.map((action, index) => (
        <button
          key={action.label}
          type="button"
          onClick={action.onClick}
          style={{ transitionDelay: open ? `${(actions.length - 1 - index) * 30}ms` : "0ms" }}
          className={cn(
            "m3-state inline-flex h-12 items-center gap-3 rounded-[var(--shape-lg)] bg-[var(--md-surface-container-high)] pl-4 pr-4 text-sm font-semibold text-foreground shadow-[var(--m3-elevation-2)] transition-all duration-200",
            open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
          )}
        >
          <span className="text-[0.8rem]">{action.label}</span>
          <span className="grid size-10 place-items-center rounded-full bg-secondary text-secondary-foreground">{action.icon}</span>
        </button>
      ))}
    </div>
  )
}

export function FabMenuTrigger({ open, onClick, className }: { open: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={open ? "Close menu" : "Open actions"}
      onClick={onClick}
      className={cn(
        "m3-state fixed right-4 bottom-[calc(var(--navbar-h)+var(--safe-bottom)+16px)] z-45 grid size-14 place-items-center rounded-[var(--shape-lg)] bg-primary-container text-on-primary-container shadow-[0_1px_3px_rgb(0_0_0/0.3),0_4px_8px_3px_rgb(0_0_0/0.15)] transition-all duration-200 active:rounded-[var(--shape-xl)] md:right-6 md:bottom-6",
        className,
      )}
    >
      <PlusIcon className={cn("size-6 transition-transform duration-300", open && "rotate-45")} />
    </button>
  )
}
