import { useEffect, useMemo, useRef, useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeftRightIcon,
  BookOpenIcon,
  CheckSquareIcon,
  ClipboardListIcon,
  CloudIcon,
  CodeIcon,
  DownloadIcon,
  FileTextIcon,
  FilmIcon,
  FolderIcon,
  GitBranchIcon,
  GlobeIcon,
  HeartPulseIcon,
  LayoutGridIcon,
  ListChecksIcon,
  MonitorIcon,
  MusicIcon,
  PlayIcon,
  SearchIcon,
  ServerIcon,
  SmartphoneIcon,
  TerminalIcon,
  ZapIcon,
  ExternalLinkIcon,
  Link2Icon,
  NetworkIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import { AppShell } from "@/components/app/app-shell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { SearchBar } from "@/components/ui/search-bar"
import { MiniLoader, LoadingState } from "@/components/ui/loading-indicator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { api, type DashboardData, type HealthData, type PinnedFolder, type Service } from "@/lib/api"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Dashboard · arr.tashif.codes" }] }),
  component: DashboardPage,
})

const ICONS: Record<string, typeof CloudIcon> = {
  cloud: CloudIcon,
  play: PlayIcon,
  encode: ArrowLeftRightIcon,
  clipboard: ClipboardListIcon,
  layout: LayoutGridIcon,
  download: DownloadIcon,
  search: SearchIcon,
  monitor: MonitorIcon,
  film: FilmIcon,
  music: MusicIcon,
  book: BookOpenIcon,
  tasks: ListChecksIcon,
  "document-edit": FileTextIcon,
  folder: FolderIcon,
  pdf: FileTextIcon,
  pen: FileTextIcon,
  globe: GlobeIcon,
  zine: BookOpenIcon,
  git: GitBranchIcon,
  zap: ZapIcon,
  terminal: TerminalIcon,
  code: CodeIcon,
  server: ServerIcon,
  health: HeartPulseIcon,
  phone: SmartphoneIcon,
  link: Link2Icon,
  network: NetworkIcon,
  dashboard: LayoutGridIcon,
  analytics: ExternalLinkIcon,
  battery: ZapIcon,
  bolt: ZapIcon,
  check: CheckSquareIcon,
  lock: CheckSquareIcon,
  alert: TriangleAlertIcon,
  close: XIcon,
  refresh: RefreshCwIcon,
}

function ServiceGlyph({ service }: { service: Service }) {
  const Icon = ICONS[service.icon] ?? GlobeIcon
  const shapes = [
    "rounded-[30%]",
    "rounded-[50%_50%_50%_16px]",
    "rounded-[50%_50%_14px_14px]",
    "rounded-[16px_50%]",
  ]
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center bg-secondary text-secondary-foreground transition-all duration-300",
        shapes[service.num % 4],
      )}
    >
      <Icon className="size-5" />
    </span>
  )
}

function queryText(service: Service) {
  return [service.name, service.app, service.desc, service.slug, ...service.aliases].join(" ").toLowerCase()
}

function keyText(service: Service) {
  return [service.name, service.slug, ...service.aliases].join(" ").toLowerCase()
}

function rankService(service: Service, term: string) {
  const keys = keyText(service).split(" ")
  if (keys.includes(term)) return 0
  if (keys.some((key) => key.startsWith(term))) return 1
  if (queryText(service).split(/\s+/).some((word) => word.startsWith(term))) return 2
  return 3
}

function DashboardPage() {
  const dashboard = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("/dashboard"),
    staleTime: 60_000,
  })
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api<HealthData>("/health"),
    refetchInterval: (query) => {
      if (query.state.error) return 15_000
      return ((query.state.data?.cached_for ?? 30) + 2) * 1000
    },
    retry: false,
  })

  const [term, setTerm] = useState("")
  const [menu, setMenu] = useState<{ folder: PinnedFolder; x: number; y: number } | null>(null)
  const pressTimer = useRef<number | null>(null)

  const data = dashboard.data
  const total = data?.total ?? 0
  const results = health.data?.results ?? {}
  const known = data
    ? data.sections.flatMap((section) => section.services).filter((service) => service.name.toLowerCase() in results)
    : []
  const up = known.filter((service) => results[service.name.toLowerCase()]).length
  const healthKnown = known.length
  const checking = health.isPending
  const healthFailed = health.isError && healthKnown === 0
  const allUp = healthKnown > 0 && up === healthKnown
  const healthPill = checking
    ? data
      ? `Checking ${total}…`
      : "Checking services…"
    : healthFailed
      ? "Health check unreachable"
      : healthKnown === 0
        ? "No services to check"
        : allUp
          ? `All ${healthKnown} up`
          : `${up} of ${healthKnown} up`

  const cleanTerm = term.trim().toLowerCase()

  const filteredSections = useMemo(() => {
    if (!data) return []
    return data.sections
      .map((section) => ({
        ...section,
        services: section.services.filter(
          (service) => !cleanTerm || queryText(service).includes(cleanTerm),
        ),
      }))
      .filter((section) => section.services.length > 0)
  }, [data, cleanTerm])

  const filteredFolders = useMemo(() => {
    if (!data) return []
    return data.pinned_folders.filter(
      (folder) =>
        !cleanTerm ||
        `${folder.name} folder drive`.toLowerCase().includes(cleanTerm) ||
        `${folder.dir_display}`.toLowerCase().includes(cleanTerm),
    )
  }, [data, cleanTerm])

  const best = useMemo(() => {
    if (!cleanTerm || !data) return null
    let top = 4
    let result: { url: string; kind: "service" | "folder" } | null = null
    for (const section of filteredSections) {
      for (const service of section.services) {
        const rank = rankService(service, cleanTerm)
        if (rank < top) {
          top = rank
          result = { url: service.target_url, kind: "service" }
        }
        if (rank === 0) return result
      }
    }
    for (const folder of filteredFolders) {
      const text = `${folder.name} folder drive`.toLowerCase()
      if (text.includes(cleanTerm)) {
        if (top > 2) result = { url: folder.public_url, kind: "folder" }
        break
      }
    }
    return result
  }, [cleanTerm, filteredSections, filteredFolders, data])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        !(event.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]")
      ) {
        event.preventDefault()
        document.getElementById("service-search")?.focus()
      }
      if (event.key === "Escape" && menu) setMenu(null)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [menu])

  useEffect(() => {
    if (!menu) return
    const close = () => setMenu(null)
    const onDown = (event: PointerEvent) => {
      if (!(event.target as HTMLElement | null)?.closest?.(".folder-menu")) close()
    }
    document.addEventListener("pointerdown", onDown)
    addEventListener("scroll", close, { passive: true })
    addEventListener("resize", close)
    return () => {
      document.removeEventListener("pointerdown", onDown)
      removeEventListener("scroll", close)
      removeEventListener("resize", close)
    }
  }, [menu])

  function openBest(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault()
      if (best) {
        if (event.metaKey || event.ctrlKey) window.open(best.url, "_blank", "noopener")
        else window.location.href = best.url
      }
    } else if (event.key === "Escape") {
      setTerm("")
      ;(event.target as HTMLInputElement).blur()
    }
  }

  return (
    <AppShell>
      <section className="flex flex-col gap-3 px-1 pb-4 pt-1 md:flex-row md:items-center md:justify-between md:gap-6 md:pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="m3-display text-[clamp(1.75rem,6vw,2.25rem)] font-extrabold tracking-[-0.035em]">
            Services
          </h1>
          <span
            role="status"
            aria-live="polite"
            className={cn(
              "inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-[0.8125rem] font-semibold transition-colors duration-300",
              checking && "bg-[var(--md-surface-container-high)] text-muted-foreground",
              !checking &&
                !healthFailed &&
                allUp &&
                "bg-[color:var(--md-ok-container)] text-[color:var(--md-on-ok-container)]",
              !checking && !healthFailed && healthKnown > 0 && !allUp &&
                "bg-[var(--md-error-container)] text-[var(--md-on-error-container)]",
              healthFailed && "bg-[var(--md-error-container)] text-[var(--md-on-error-container)]",
              !checking && !healthFailed && healthKnown === 0 &&
                "bg-[var(--md-surface-container-high)] text-muted-foreground",
            )}
          >
            {checking ? (
              <MiniLoader />
            ) : (
              <span
                className={cn(
                  "size-2 rounded-full",
                  allUp ? "bg-[var(--md-ok)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--md-ok)_22%,transparent)]" : "bg-[var(--md-error)]",
                )}
              />
            )}
            {healthPill}
          </span>
        </div>
        <SearchBar
          id="service-search"
          value={term}
          onValueChange={setTerm}
          onKeyDown={openBest}
          placeholder="Search services"
          aria-label="Search services"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          className="md:max-w-[420px]"
          trailing={
            <kbd className="hidden h-6 items-center rounded-md border border-[var(--md-outline-variant)] px-2 font-mono text-[0.7rem] text-muted-foreground sm:inline-flex">
              /
            </kbd>
          }
        />
      </section>

      {filteredFolders.length > 0 ? (
        <section aria-label="Pinned folders" className="mb-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-1 pb-1">
            {filteredFolders.map((folder) => (
              <a
                key={folder.name}
                href={folder.public_url}
                target="_blank"
                rel="noopener noreferrer"
                title={folder.dir_display}
                onContextMenu={(event) => {
                  event.preventDefault()
                  setMenu({ folder, x: event.clientX, y: event.clientY })
                }}
                onPointerDown={(event) => {
                  if (event.pointerType !== "touch") return
                  if (pressTimer.current) window.clearTimeout(pressTimer.current)
                  pressTimer.current = window.setTimeout(
                    () => setMenu({ folder, x: event.clientX, y: event.clientY }),
                    550,
                  )
                }}
                onPointerUp={() => {
                  if (pressTimer.current) window.clearTimeout(pressTimer.current)
                }}
                onPointerMove={() => {
                  if (pressTimer.current) window.clearTimeout(pressTimer.current)
                }}
                className={cn(
                  "m3-state inline-flex h-9 shrink-0 items-center gap-2 rounded-[var(--shape-full)] border border-[var(--md-outline-variant)] px-3.5 text-[0.8125rem] font-semibold text-[var(--md-on-surface-variant)] transition-all hover:border-transparent hover:bg-secondary hover:text-secondary-foreground",
                  cleanTerm && filteredFolders.length === 1 && "border-primary shadow-[inset_0_0_0_1px_var(--md-primary)]",
                )}
              >
                <FolderIcon className="size-[18px] text-primary" />
                {folder.name}
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {dashboard.isPending ? (
        <LoadingState title="Reading services" subtitle="Loading shortcuts and pinned folders." />
      ) : dashboard.isError ? (
        <Card className="items-center gap-3 rounded-[var(--shape-xl)] border-0 bg-[var(--md-surface-container-low)] p-8 text-center shadow-none">
          <div className="grid size-14 place-items-center rounded-full bg-[var(--md-error-container)] text-[var(--md-on-error-container)]">
            <TriangleAlertIcon className="size-7" />
          </div>
          <div>
            <div className="text-lg font-semibold">Could not load services</div>
            <p className="mt-1 text-sm text-muted-foreground">
              {(dashboard.error as Error).message}
            </p>
          </div>
          <Button variant="tonal" onClick={() => dashboard.refetch()}>
            <RefreshCwIcon />
            Retry
          </Button>
        </Card>
      ) : (
        <>
          <div className="columns-1 gap-4 min-[700px]:columns-2 min-[1180px]:columns-3 min-[1680px]:columns-4">
            {filteredSections.map((section) => (
              <section key={section.id} className="mb-4 break-inside-avoid">
                <h2 className="m-0 mb-1.5 flex items-center gap-2 px-1.5 text-[0.75rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  <span>{section.label}</span>
                  <Badge
                    variant="secondary"
                    className="h-5 min-w-5 rounded-full px-1.5 text-[0.6875rem] font-bold tracking-normal"
                  >
                    {section.services.length}
                  </Badge>
                </h2>
                <div className="flex flex-col gap-0.5">
                  {section.services.map((service) => {
                    const status = results[service.name.toLowerCase()]
                    const isBest = best?.kind === "service" && best.url === service.target_url
                    const primaryUrl = service.has_public ? service.public_url! : service.local_url
                    const Icon = ICONS[service.icon] ?? GlobeIcon
                    return (
                      <div
                        key={service.slug}
                        className={cn(
                          "m3-enter flex min-h-[60px] items-center gap-1 rounded-[var(--shape-xs)] bg-[var(--md-surface-container-low)] pr-2 transition-colors duration-200 first:rounded-t-[var(--shape-lg-inc)] last:rounded-b-[var(--shape-lg-inc)] hover:bg-[var(--md-surface-container)]",
                          isBest && "shadow-[inset_0_0_0_2px_var(--md-primary)]",
                        )}
                        style={{ animationDelay: `${Math.min(service.num, 14) * 18}ms` }}
                      >
                        <a
                          href={primaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={primaryUrl}
                          className="m3-state flex min-w-0 flex-1 items-center gap-3 self-stretch rounded-[inherit] py-2.5 pl-2.5 pr-1"
                        >
                          <ServiceGlyph service={service} />
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="flex items-center gap-2 text-[0.95rem] font-semibold leading-tight tracking-[-0.005em]">
                              <span className="truncate">{service.name}</span>
                              <span
                                title="Health"
                                className={cn(
                                  "size-2 shrink-0 rounded-full transition-colors duration-300",
                                  checking && "animate-pulse bg-primary",
                                  !checking && status === true && "bg-[var(--md-ok)] shadow-[0_0_0_2.5px_color-mix(in_srgb,var(--md-ok)_22%,transparent)]",
                                  !checking && status === false && "bg-[var(--md-error)] shadow-[0_0_0_2.5px_color-mix(in_srgb,var(--md-error)_22%,transparent)]",
                                  !checking && status === undefined && "bg-[var(--md-outline)]",
                                )}
                              />
                            </span>
                            <span className="truncate text-[0.78rem] leading-tight text-muted-foreground">
                              {service.app} · {service.desc}
                            </span>
                          </span>
                        </a>
                        <span className="flex shrink-0 items-center gap-1">
                          <a
                            href={service.short_path}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`${service.short_path} → ${service.target_url}`}
                            className="m3-state mr-1 hidden rounded-[var(--shape-sm)] px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold text-[var(--md-outline)] transition-colors hover:bg-secondary hover:text-secondary-foreground min-[421px]:inline-block"
                          >
                            {service.short_path}
                          </a>
                          {service.has_local ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    variant="tonal"
                                    size="icon"
                                    aria-label={`Open ${service.name} on tailnet`}
                                    render={<a href={service.local_url} target="_blank" rel="noopener noreferrer" />}
                                    className="size-9 rounded-[var(--shape-md)]"
                                  />
                                }
                              >
                                <NetworkIcon className="size-[18px]" />
                              </TooltipTrigger>
                              <TooltipContent>Tailnet · {service.local_display}</TooltipContent>
                            </Tooltip>
                          ) : null}
                          {service.has_public ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    variant="filled"
                                    size="icon"
                                    aria-label={`Open ${service.name} publicly`}
                                    render={<a href={service.public_url!} target="_blank" rel="noopener noreferrer" />}
                                    className="size-9 rounded-[var(--shape-md)]"
                                  />
                                }
                              >
                                <GlobeIcon className="size-[18px]" />
                              </TooltipTrigger>
                              <TooltipContent>Public · {service.public_display}</TooltipContent>
                            </Tooltip>
                          ) : null}
                        </span>
                        {!service.has_public && service.has_local && service.local_url ? (
                          <span className="hidden" aria-hidden="true">
                            <Icon />
                          </span>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
          {filteredSections.length === 0 && filteredFolders.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nothing matches.</p>
          ) : null}
        </>
      )}

      {menu ? (
        <div
          className="folder-menu fixed z-[90] min-w-[210px] overflow-hidden rounded-[var(--shape-md)] bg-[var(--md-surface-container-high)] py-1.5 shadow-[var(--m3-elevation-3)]"
          style={{
            left: Math.max(8, Math.min(menu.x, window.innerWidth - 230)),
            top: Math.min(menu.y + 6, window.innerHeight - 150),
          }}
          role="menu"
        >
          <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
            {menu.folder.name}
          </div>
          <a
            role="menuitem"
            href={menu.folder.public_url}
            target="_blank"
            rel="noopener noreferrer"
            className="m3-state flex h-10 items-center gap-3 px-3 text-sm font-medium text-foreground"
            onClick={() => setMenu(null)}
          >
            <ExternalLinkIcon className="size-5" />
            Open public
          </a>
          <a
            role="menuitem"
            href={menu.folder.local_url}
            target="_blank"
            rel="noopener noreferrer"
            className="m3-state flex h-10 items-center gap-3 px-3 text-sm font-medium text-foreground"
            onClick={() => setMenu(null)}
          >
            <NetworkIcon className="size-5" />
            Open on tailnet
          </a>
        </div>
      ) : null}
    </AppShell>
  )
}
