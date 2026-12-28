import { useEffect, useMemo, useRef, useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  BatteryChargingIcon,
  BatteryIcon,
  CheckIcon,
  CopyIcon,
  MonitorIcon,
  NetworkIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
  WifiOffIcon,
} from "lucide-react"
import { AppShell } from "@/components/app/app-shell"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Fab, ExtendedFab } from "@/components/ui/fab"
import { LoadingState } from "@/components/ui/loading-indicator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { api, type TailscaleData, type TailscaleDevice } from "@/lib/api"
import { titleCase } from "@/lib/format"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/tailscale")({
  head: () => ({ meta: [{ title: "Network · arr.tashif.codes" }] }),
  component: NetworkPage,
})

function OnlineChip({ online }: { online: boolean }) {
  return online ? (
    <Badge
      variant="secondary"
      className="h-7 shrink-0 gap-1.5 rounded-full bg-[var(--md-ok-container)] px-2.5 text-xs font-semibold text-[var(--md-on-ok-container)]"
    >
      <span className="size-1.5 rounded-full bg-current" />
      Online
    </Badge>
  ) : (
    <Badge
      variant="secondary"
      className="h-7 shrink-0 gap-1.5 rounded-full bg-[var(--md-surface-container-high)] px-2.5 text-xs font-semibold text-muted-foreground"
    >
      <WifiOffIcon className="size-3.5" />
      Offline
    </Badge>
  )
}

function BatteryBadge({
  battery,
}: {
  battery?: { percent: number; status: string; charging: boolean }
}) {
  if (!battery) return null
  const low = battery.percent <= 20 && !battery.charging
  return (
    <span
      title={`Battery ${battery.status.toLowerCase()}`}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[var(--md-surface-container-high)] px-2 text-xs font-semibold text-muted-foreground",
        low && "bg-[var(--md-error-container)] text-[var(--md-on-error-container)]",
      )}
    >
      {battery.charging ? (
        <BatteryChargingIcon className="size-4" />
      ) : (
        <BatteryIcon className="size-4" />
      )}
      {battery.percent}%
    </span>
  )
}

function NetworkPage() {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const copyTimer = useRef<number | null>(null)

  const devices = useQuery({
    queryKey: ["tailscale"],
    queryFn: () => api<TailscaleData>("/tailscale/devices?battery=1"),
    refetchInterval: (query) => {
      if (busy) return false
      return ((query.state.data?.cached_for ?? 60) + 2) * 1000
    },
    retry: false,
  })

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden && !busy) void devices.refetch()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [busy, devices])

  const data = devices.data
  const error = devices.error ? (devices.error as Error).message : data?.error
  const total = data?.total ?? 0
  const onlineCount = data?.online_count ?? 0
  const offlineCount = total - onlineCount

  const sortedDevices = useMemo(() => data?.devices ?? [], [data])

  async function refresh() {
    if (busy) return
    setBusy(true)
    try {
      const [next] = await Promise.all([
        api<TailscaleData>("/tailscale/devices?fresh=1&battery=1"),
        new Promise((resolve) => window.setTimeout(resolve, 700)),
      ])
      queryClient.setQueryData(["tailscale"], next)
      toast.success("Devices updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not refresh devices")
      void devices.refetch()
    } finally {
      setBusy(false)
    }
  }

  function copyIP(device: TailscaleDevice) {
    const ip = device.tailscale_ip
    if (ip === "—") return
    navigator.clipboard.writeText(ip).then(() => {
      setCopied(ip)
      toast.success(`Copied ${ip}`)
      if (copyTimer.current) window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopied(null), 1500)
    })
  }

  const checkedLabel = data?.checked_at
    ? new Date(data.checked_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null

  return (
    <AppShell>
      <section className="px-1 pb-4 pt-1 md:pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="m3-display text-[clamp(1.75rem,6vw,2.25rem)] font-extrabold tracking-[-0.035em]">
            Network
          </h1>
          {data ? (
            <div className="flex flex-wrap items-center gap-2" role="status" aria-live="polite">
              <span className="inline-flex h-8 items-center gap-2 rounded-full bg-[var(--md-ok-container)] px-3.5 text-[0.8125rem] font-semibold text-[var(--md-on-ok-container)]">
                <span className="size-2 rounded-full bg-[var(--md-ok)]" />
                {onlineCount} of {total} online
              </span>
              {offlineCount > 0 ? (
                <span className="inline-flex h-8 items-center gap-2 rounded-full bg-[var(--md-error-container)] px-3.5 text-[0.8125rem] font-semibold text-[var(--md-on-error-container)]">
                  <span className="size-2 rounded-full bg-[var(--md-error)]" />
                  {offlineCount} offline
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {devices.isPending ? (
        <LoadingState
          title="Asking Tailscale for devices…"
          subtitle="Fetching devices and battery levels from your tailnet."
        />
      ) : error ? (
        <Card className="gap-4 rounded-[var(--shape-xl)] border-0 bg-[var(--md-error-container)] p-5 text-[var(--md-on-error-container)] shadow-none">
          <div className="flex items-center gap-3">
            <TriangleAlertIcon className="size-6 shrink-0" />
            <div className="text-lg font-semibold">Could not fetch devices</div>
          </div>
          <div className="break-all text-sm leading-relaxed">{error}</div>
          <div className="space-y-1 text-sm leading-relaxed opacity-90">
            <div>
              Tailnet: <code className="rounded-md bg-black/15 px-1.5 py-0.5 font-mono text-xs">{data?.tailnet ?? "-"}</code>. Set{" "}
              <code className="rounded-md bg-black/15 px-1.5 py-0.5 font-mono text-xs">TAILSCALE_TAILNET</code> to{" "}
              <code className="rounded-md bg-black/15 px-1.5 py-0.5 font-mono text-xs">-</code> or your tailnet name.
            </div>
            <div>
              The OAuth client needs the <code className="rounded-md bg-black/15 px-1.5 py-0.5 font-mono text-xs">devices:read</code>{" "}
              scope. Create one at login.tailscale.com, under Settings, then OAuth clients.
            </div>
          </div>
          <div>
            <Button variant="tonal" onClick={() => devices.refetch()} disabled={devices.isFetching}>
              <RefreshCwIcon />
              Retry
            </Button>
          </div>
        </Card>
      ) : total === 0 ? (
        <Card className="items-center gap-2 rounded-[var(--shape-xl)] border-0 bg-[var(--md-surface-container-low)] p-10 text-center shadow-none">
          <div className="mb-2 grid size-12 place-items-center rounded-[var(--shape-lg)] bg-secondary text-secondary-foreground">
            <NetworkIcon className="size-6" />
          </div>
          <div className="text-lg font-semibold">No devices found</div>
          <p className="text-sm text-muted-foreground">Check your Tailscale token and tailnet name.</p>
        </Card>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-2.5 px-1">
            <h2 className="m3-headline text-2xl font-bold">Devices</h2>
            <Badge variant="secondary" className="h-6 min-w-6 rounded-full px-2 text-xs font-bold">
              {total}
            </Badge>
          </div>

          {/* desktop segmented table */}
          <div className="hidden flex-col gap-[3px] sm:flex">
            <div
              className="grid items-center rounded-t-[var(--shape-lg-inc)] bg-secondary px-5 py-3 text-xs font-semibold uppercase tracking-wider text-secondary-foreground"
              style={{ gridTemplateColumns: "1.3fr 1fr 11rem 5.5rem 7rem 7rem" }}
            >
              <span>Hostname</span>
              <span>User</span>
              <span>Tailscale IP</span>
              <span>OS</span>
              <span>Status</span>
              <span>Last seen</span>
            </div>
            {sortedDevices.map((device, index) => {
              const battery = data?.batteries[device.tailscale_ip]
              const isLast = index === sortedDevices.length - 1
              return (
                <div
                  key={device.id || device.tailscale_ip}
                  className={cn(
                    "grid items-center bg-[var(--md-surface-container-low)] px-5 py-3.5 transition-colors hover:bg-[var(--md-surface-container)]",
                    isLast && "rounded-b-[var(--shape-lg-inc)]",
                  )}
                  style={{ gridTemplateColumns: "1.3fr 1fr 11rem 5.5rem 7rem 7rem" }}
                >
                  <div className="min-w-0 pr-4">
                    <div className="flex min-w-0 items-center gap-2 text-base font-semibold">
                      <span className="truncate">{device.hostname}</span>
                      <BatteryBadge battery={battery} />
                    </div>
                    {device.client_version ? (
                      <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        v{device.client_version}
                      </div>
                    ) : null}
                  </div>
                  <div className="truncate pr-4 font-mono text-[13px] text-muted-foreground">{device.user}</div>
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-[13px] font-medium">{device.tailscale_ip}</span>
                    {device.tailscale_ip !== "—" ? (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="text"
                              size="icon-sm"
                              aria-label={`Copy ${device.tailscale_ip}`}
                              onClick={() => copyIP(device)}
                              className="-my-1 size-8"
                            />
                          }
                        >
                          {copied === device.tailscale_ip ? (
                            <CheckIcon className="size-[18px]" />
                          ) : (
                            <CopyIcon className="size-[18px]" />
                          )}
                        </TooltipTrigger>
                        <TooltipContent>Copy IP</TooltipContent>
                      </Tooltip>
                    ) : null}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {device.os === device.os.toLowerCase() ? titleCase(device.os) : device.os}
                  </div>
                  <div>
                    <OnlineChip online={device.online} />
                  </div>
                  <div className="font-mono text-xs text-muted-foreground">{device.last_seen}</div>
                </div>
              )
            })}
          </div>

          {/* phones segmented list cards */}
          <div className="flex flex-col gap-[3px] sm:hidden">
            {sortedDevices.map((device, index) => {
              const battery = data?.batteries[device.tailscale_ip]
              return (
                <div
                  key={device.id || device.tailscale_ip}
                  className={cn(
                    "m3-enter rounded-[var(--shape-xs)] bg-[var(--md-surface-container-low)] p-4",
                    index === 0 && "rounded-t-[var(--shape-lg-inc)]",
                    index === sortedDevices.length - 1 && "rounded-b-[var(--shape-lg-inc)]",
                  )}
                  style={{ animationDelay: `${Math.min(index, 12) * 18}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-[30%] bg-secondary text-secondary-foreground",
                        !device.online && "opacity-55",
                      )}
                    >
                      <MonitorIcon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-2 text-base font-semibold">
                        <span className="truncate">{device.hostname}</span>
                        <BatteryBadge battery={battery} />
                      </div>
                      <div className="flex items-center gap-1 font-mono text-[13px] text-muted-foreground">
                        <span>{device.tailscale_ip}</span>
                        {device.tailscale_ip !== "—" ? (
                          <Button
                            variant="text"
                            size="icon-sm"
                            aria-label={`Copy ${device.tailscale_ip}`}
                            onClick={() => copyIP(device)}
                            className="-my-1 size-8"
                          >
                            {copied === device.tailscale_ip ? (
                              <CheckIcon className="size-[18px]" />
                            ) : (
                              <CopyIcon className="size-[18px]" />
                            )}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <OnlineChip online={device.online} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 pl-[52px] font-mono text-xs text-muted-foreground">
                    <span>{device.os === device.os.toLowerCase() ? titleCase(device.os) : device.os}</span>
                    <span>·</span>
                    <span>{device.last_seen}</span>
                    {device.user ? (
                      <>
                        <span>·</span>
                        <span className="truncate">{device.user}</span>
                      </>
                    ) : null}
                    {device.client_version ? (
                      <>
                        <span>·</span>
                        <span>v{device.client_version}</span>
                      </>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-muted-foreground">
            <span>Refreshes every {data?.cached_for ?? 60}s</span>
            {checkedLabel ? <span>Checked {checkedLabel}</span> : null}
          </div>
        </>
      )}

      <Fab
        className="md:hidden"
        icon={<RefreshCwIcon />}
        label="Refresh devices"
        busy={busy}
        onClick={refresh}
      />
      <ExtendedFab
        className="fixed right-6 bottom-6 z-45 hidden md:inline-flex"
        icon={<RefreshCwIcon />}
        busy={busy}
        onClick={refresh}
      >
        Refresh
      </ExtendedFab>
    </AppShell>
  )
}
