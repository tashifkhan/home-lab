import { useState, type ReactNode } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import {
  BarChart3Icon,
  LayoutDashboardIcon,
  Link2Icon,
  LogOutIcon,
  NetworkIcon,
  PaletteIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { AppearanceDialog } from "@/components/app/appearance-dialog"
import {
  api,
  type AnalyticsReport,
  type DashboardData,
  type ShortcutData,
  type TailscaleData,
} from "@/lib/api"
import { cn } from "@/lib/utils"

const NAV = [
  { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboardIcon },
  { href: "/tailscale", label: "Network", short: "Network", icon: NetworkIcon },
  { href: "/go", label: "Links", short: "Links", icon: Link2Icon },
  { href: "/analytics", label: "Analytics", short: "Analytics", icon: BarChart3Icon },
] as const

const TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/tailscale": "Network",
  "/go": "Links",
  "/analytics": "Analytics",
  "/components": "Components",
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const queryClient = useQueryClient()
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  const title = TITLES[pathname] ?? "arr.tashif.codes"

  function warm(href: string) {
    if (href === "/") {
      void queryClient.prefetchQuery({
        queryKey: ["dashboard"],
        queryFn: () => api<DashboardData>("/dashboard"),
        staleTime: 30_000,
      })
    } else if (href === "/go") {
      void queryClient.prefetchQuery({
        queryKey: ["shortcuts"],
        queryFn: () => api<ShortcutData>("/shortcuts"),
        staleTime: 30_000,
      })
    } else if (href === "/tailscale") {
      void queryClient.prefetchQuery({
        queryKey: ["tailscale"],
        queryFn: () => api<TailscaleData>("/tailscale/devices?battery=1"),
        staleTime: 10_000,
      })
    } else if (href === "/analytics") {
      void (async () => {
        try {
          const report = await queryClient.fetchQuery({
            queryKey: ["analytics-report", ""],
            queryFn: () => api<AnalyticsReport>("/analytics"),
            staleTime: 5_000,
          })
          if (!report.selected) return
          await queryClient.prefetchQuery({
            queryKey: ["analytics-history", report.selected, "1h", "host", ""],
            queryFn: () =>
              api(
                `/analytics/history?${new URLSearchParams({
                  machine: report.selected,
                  period: "1h",
                  kind: "host",
                  name: "",
                })}`,
              ),
            staleTime: 5_000,
          })
        } catch {
          // the page retries normally if the warm-up fails
        }
      })()
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* top app bar: phones and small tablets */}
      <header className="sticky top-0 z-40 bg-background/95 pt-[var(--safe-top)] backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center gap-3 px-3 md:pt-1">
          <Link to="/" className="m3-state flex h-12 min-w-0 items-center gap-2.5 rounded-full pr-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
            <img
              src="/static/icons/icon-192x192.png?v=3"
              alt=""
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-full object-cover"
            />
            <span className="truncate text-[1.05rem] font-semibold tracking-[-0.01em]">
              {title === "Dashboard" ? "arr.tashif.codes" : title}
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="text"
              size="icon"
              aria-label="Appearance"
              onClick={() => setAppearanceOpen(true)}
            >
              <PaletteIcon className="size-[22px]" />
            </Button>
            <form method="post" action="/logout" className="contents">
              <Button variant="text" size="icon" aria-label="Sign out" type="submit">
                <LogOutIcon className="size-[22px]" />
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* navigation rail / drawer: tablets and desktops */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--side-w)] flex-col items-center gap-1 border-r border-[var(--md-outline-variant)]/50 bg-[var(--md-surface-container-low)] px-2 py-4 md:flex xl:items-stretch xl:px-3">
        <Link
          to="/"
          aria-label="arr.tashif.codes home"
          className="m3-state mb-4 flex h-12 items-center gap-2.5 rounded-full px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 xl:px-2"
        >
          <img
            src="/static/icons/icon-192x192.png?v=3"
            alt=""
            width={36}
            height={36}
            className="size-9 shrink-0 rounded-full object-cover"
          />
          <span className="hidden truncate text-[1.05rem] font-semibold tracking-[-0.01em] xl:inline">
            arr<span className="text-primary">.tashif</span>.codes
          </span>
        </Link>

        <nav className="flex w-full flex-1 flex-col items-center gap-1 xl:items-stretch" aria-label="Primary">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                to={item.href}
                aria-current={active ? "page" : undefined}
                onPointerEnter={() => warm(item.href)}
                onFocus={() => warm(item.href)}
                onPointerDown={() => warm(item.href)}
                className={cn(
                  "m3-state flex w-[72px] flex-col items-center gap-1 rounded-[var(--shape-lg)] px-2 py-1.5 text-[0.72rem] font-semibold transition-colors xl:w-full xl:flex-row xl:gap-3 xl:rounded-full xl:px-3 xl:py-0 xl:text-sm",
                  active
                    ? "text-foreground xl:bg-secondary xl:text-secondary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-14 place-items-center rounded-full transition-colors xl:h-10 xl:w-10 xl:bg-transparent",
                    active && "bg-secondary text-secondary-foreground",
                  )}
                >
                  <Icon className="size-6" />
                </span>
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="flex w-full flex-col items-center gap-1 xl:items-stretch">
          <button
            type="button"
            onClick={() => setAppearanceOpen(true)}
            className="m3-state flex w-[72px] flex-col items-center gap-1 rounded-[var(--shape-lg)] px-2 py-1.5 text-[0.72rem] font-semibold text-muted-foreground transition-colors hover:text-foreground xl:w-full xl:flex-row xl:gap-3 xl:rounded-full xl:px-3 xl:py-0 xl:text-sm"
          >
            <span className="grid h-8 w-14 place-items-center rounded-full xl:h-10 xl:w-10">
              <PaletteIcon className="size-6" />
            </span>
            <span>Appearance</span>
          </button>
          <form method="post" action="/logout">
            <button
              type="submit"
              className="m3-state flex w-[72px] flex-col items-center gap-1 rounded-[var(--shape-lg)] px-2 py-1.5 text-[0.72rem] font-semibold text-muted-foreground transition-colors hover:text-foreground xl:w-full xl:flex-row xl:gap-3 xl:rounded-full xl:px-3 xl:py-0 xl:text-sm"
            >
              <span className="grid h-8 w-14 place-items-center rounded-full xl:h-10 xl:w-10">
                <LogOutIcon className="size-6" />
              </span>
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* page content */}
      <div className="md:pl-[var(--side-w)]">
        <main className="mx-auto w-full max-w-[1480px] px-3 pb-[calc(var(--navbar-h)+var(--safe-bottom)+24px)] pt-2 sm:px-5 md:px-6 md:pb-12 md:pt-6 xl:px-8">
          {children}
        </main>
      </div>

      {/* mobile floating navigation bar */}
      <nav
        aria-label="Primary"
        className="m3-bottom-nav fixed bottom-[calc(12px+var(--safe-bottom))] left-1/2 z-50 w-[min(360px,calc(100vw-24px))] -translate-x-1/2 md:hidden"
      >
        <div className="grid h-[72px] grid-cols-4 items-center gap-1 rounded-[calc(var(--shape-xl))] border border-white/10 bg-[color-mix(in_srgb,var(--md-primary)_8%,var(--md-surface-container-high))] px-2 shadow-[0_10px_30px_rgb(0_0_0/0.5)]">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                to={item.href}
                aria-current={active ? "page" : undefined}
                onPointerEnter={() => warm(item.href)}
                onFocus={() => warm(item.href)}
                onPointerDown={() => warm(item.href)}
                onTouchStart={() => warm(item.href)}
                className={cn(
                  "m3-state flex h-14 flex-col items-center justify-center gap-1 rounded-[var(--shape-lg)] px-1 text-[0.68rem] font-semibold leading-none transition-colors duration-200",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-16 place-items-center rounded-full transition-colors duration-200",
                    active && "bg-secondary text-secondary-foreground",
                  )}
                >
                  <Icon className="size-[22px]" />
                </span>
                <span>{item.short}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      <AppearanceDialog open={appearanceOpen} onOpenChange={setAppearanceOpen} />
    </div>
  )
}
