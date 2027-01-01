import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Link, useRouter, useRouterState } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { LogOutIcon, PaletteIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AppearanceDialog } from "@/components/app/appearance-dialog"
import { useTabSwipe } from "@/components/app/use-tab-swipe"
import { MobileNav } from "@/components/app/mobile-nav"
import {
  api,
  type AnalyticsReport,
  type DashboardData,
  type ShortcutData,
  type TailscaleData,
} from "@/lib/api"
import { NAV, isActiveNav } from "@/lib/nav"
import { cn } from "@/lib/utils"

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const router = useRouter()
  const swipe = useTabSwipe(pathname)
  const queryClient = useQueryClient()
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  const searchFocusPending = useRef(false)

  const barRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const [pageTitle, setPageTitle] = useState("")
  const [collapsed, setCollapsed] = useState(false)

  useLayoutEffect(() => {
    const bar = barRef.current
    const main = mainRef.current
    if (!bar || !main) return

    // Account for safe-area insets, wrapped titles and restored scroll positions.
    let observer: IntersectionObserver | undefined
    function observeHeading() {
      observer?.disconnect()
      const heading = main?.querySelector("h1")
      const height = bar?.offsetHeight
      if (!heading || !height) {
        setCollapsed(false)
        return
      }
      setPageTitle(heading.textContent?.trim() ?? "")
      const update = (bottom: number) => {
        setCollapsed(bottom <= height)
      }
      update(heading.getBoundingClientRect().bottom)
      observer = new IntersectionObserver(([entry]) => update(entry.boundingClientRect.bottom), {
        rootMargin: `-${height}px 0px 0px 0px`,
      })
      observer.observe(heading)
    }
    observeHeading()
    const resize = new ResizeObserver(observeHeading)
    resize.observe(bar)
    const content = new MutationObserver(observeHeading)
    content.observe(main, { childList: true })
    return () => {
      content.disconnect()
      resize.disconnect()
      observer?.disconnect()
    }
  }, [pathname])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (cancelled) return
      for (const item of NAV) {
        void router.preloadRoute({ to: item.href as never }).catch(() => {})
      }
    }, 100)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [router])

  useEffect(() => {
    if (!searchFocusPending.current) return
    searchFocusPending.current = false
    const timer = window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>("input[data-search-shortcut]")
      if (input) {
        input.focus()
        input.select()
      }
    }, 40)
    return () => window.clearTimeout(timer)
  }, [pathname])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
      const target = event.target as HTMLElement | null
      if (target?.closest?.("input, textarea, select, [contenteditable]")) return
      if (document.querySelector('[role="dialog"]')) return
      if (event.key >= "1" && event.key <= "4") {
        const item = NAV[Number(event.key) - 1]
        if (!item) return
        event.preventDefault()
        if (!isActiveNav(pathname, item.href)) void router.navigate({ to: item.href as never })
        return
      }
      if (event.key === "/") {
        event.preventDefault()
        const input = document.querySelector<HTMLInputElement>("input[data-search-shortcut]")
        if (input) {
          input.focus()
          input.select()
          return
        }
        searchFocusPending.current = true
        void router.navigate({ to: "/" as never })
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [pathname, router])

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
      <header ref={barRef} className="sticky top-0 z-40 bg-background/95 pt-[var(--safe-top)] backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center gap-3 px-3 md:pt-1">
          <Link to="/" aria-label="Dashboard home" className="m3-state flex h-12 min-w-0 items-center gap-2.5 rounded-full pr-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
            <img
              src="/static/icons/icon-192x192.png?v=3"
              alt=""
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-full object-cover"
            />
            <span className="mobile-bar-title grid min-w-0 overflow-hidden text-[1.05rem] font-semibold tracking-[-0.01em]">
              <span className="truncate" aria-hidden={collapsed}>arr.tashif.codes</span>
              <span className="truncate" aria-hidden={!collapsed}>{pageTitle}</span>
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
          {NAV.map((item, index) => {
            const active = isActiveNav(pathname, item.href)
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
                <kbd
                  aria-hidden="true"
                  className="ml-auto hidden h-[22px] w-[22px] place-items-center rounded-md border border-current/30 font-mono text-[0.7rem] font-semibold xl:grid"
                >
                  {index + 1}
                </kbd>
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
        <main {...swipe} ref={mainRef} className="mx-auto w-full max-w-[1480px] px-3 pb-[calc(var(--navbar-h)+var(--safe-bottom)+24px)] pt-2 sm:px-5 md:px-6 md:pb-12 md:pt-6 xl:px-8">
          {children}
        </main>
      </div>

      <MobileNav pathname={pathname} warm={warm} />

      <AppearanceDialog open={appearanceOpen} onOpenChange={setAppearanceOpen} />
    </div>
  )
}
