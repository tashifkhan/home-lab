import { pulse } from "@/lib/haptics"
import { getCoreRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table"
import { DrainChart } from "@/components/app/drain-chart"
import { useEffect, useMemo, useRef, useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  BatteryChargingIcon,
  BatteryIcon,
  BoxesIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDotIcon,
  CloudIcon,
  DatabaseIcon,
  FolderIcon,
  GlobeIcon,
  HeartPulseIcon,
  LaptopIcon,
  ListIcon,
  PauseIcon,
  PlayIcon,
  RefreshCwIcon,
  SearchIcon,
  ServerIcon,
  SmartphoneIcon,
  ThermometerIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PageLoading, MiniLoader } from "@/components/ui/loading-indicator"
import { TextField } from "@/components/ui/text-field"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  api,
  type AnalyticsHistory,
  type AnalyticsReport,
  type FleetMachine,
  type HistorySeriesPoint,
  type StopPayload,
} from "@/lib/api"
import {
  age,
  batteryColor,
  batteryNote,
  batteryState,
  bucket,
  bytes,
  clock,
  fmt,
  pct,
  rate,
  sensorLocation,
  sensorName,
  temp,
} from "@/lib/format"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/_app/analytics")({
  head: () => ({ meta: [{ title: "Analytics · arr.tashif.codes" }] }),
  component: AnalyticsPage,
})

type Row = Record<string, any>
type TabName =
  | "Processes"
  | "Ports"
  | "Projects"
  | "Containers"
  | "Requests"
  | "Network"
  | "Storage"
  | "Sensors"
type Column = [key: string, label: string, format?: (value: any) => string, wide?: boolean]
type Period = "1h" | "24h" | "7d"
type MetricKey = "rx,tx" | "read,write" | "success,redirects,errors,failures" | "cpu" | "ram" | "battery" | "watts"
type Scope = { kind: "host" | "interface" | "project" | "container" | "proxy"; name: string }

const TABS: TabName[] = [
  "Processes",
  "Ports",
  "Projects",
  "Containers",
  "Requests",
  "Network",
  "Storage",
  "Sensors",
]
const TAB_ICONS: Record<TabName, typeof ListIcon> = {
  Processes: ListIcon,
  Ports: CircleDotIcon,
  Projects: FolderIcon,
  Containers: BoxesIcon,
  Requests: GlobeIcon,
  Network: ArrowUpDownIcon,
  Storage: DatabaseIcon,
  Sensors: ThermometerIcon,
}
const TAB_DEFAULTS: Record<TabName, string> = {
  Processes: "cpu",
  Ports: "port",
  Projects: "rx",
  Containers: "rx",
  Requests: "requests",
  Network: "rx",
  Storage: "percent",
  Sensors: "current",
}
const PRIMARY_COLUMN: Record<TabName, string> = {
  Processes: "name",
  Ports: "port",
  Projects: "name",
  Containers: "name",
  Requests: "name",
  Network: "name",
  Storage: "mount",
  Sensors: "sensor",
}
const KINDS: Partial<Record<TabName, Scope["kind"]>> = {
  Projects: "project",
  Containers: "container",
  Requests: "proxy",
  Network: "interface",
}
const COLORS = ["var(--an-accent)", "var(--an-mint)", "var(--an-blue)", "var(--md-error)"]
const TITLES: Record<string, string> = {
  cpu: "CPU",
  ram: "Memory",
  battery: "Battery charge",
  watts: "Battery drain",
  rx: "Downloaded",
  tx: "Uploaded",
  read: "Disk read",
  write: "Disk write",
  success: "2xx",
  redirects: "3xx",
  errors: "4xx",
  failures: "5xx",
}

const traffic: Column[] = [
  ["rx", "Download", bytes],
  ["tx", "Upload", bytes],
]
const io: Column[] = [
  ["read", "Read", bytes],
  ["write", "Write", bytes],
]
const requests: Column[] = [
  ["requests", "Requests", fmt],
  ["success", "2xx", fmt],
  ["redirects", "3xx", fmt],
  ["errors", "4xx", fmt],
  ["failures", "5xx", fmt],
]
const keep = (cols: Column[], names: string[]): Column[] =>
  cols.map(([key, label, format]) => [key, label, format, !names.includes(key)])

const COLUMNS: Record<TabName, Column[]> = {
  Processes: keep(
    [
      ["pid", "PID"],
      ["name", "Process"],
      ["cpu", "CPU", pct],
      ["rss", "RSS", bytes],
      ["stop", "Action"],
      ["username", "User"],
      ["status", "State"],
      ["ppid", "Parent"],
      ["nice", "Nice"],
      ["num_threads", "Threads"],
      ["age", "Age", age],
      ["vms", "Virtual", bytes],
      ["seconds", "CPU time", age],
    ],
    ["pid", "name", "cpu", "rss", "stop", "username"],
  ),
  Ports: keep(
    [
      ["port", "Port"],
      ["protocol", "Protocol"],
      ["address", "Local bind"],
      ["name", "Process"],
      ["pid", "PID"],
      ["stop", "Action"],
      ["username", "User"],
    ],
    ["port", "address", "name", "stop"],
  ),
  Projects: keep(
    [["name", "Compose project"], ["running", "Running"], ...traffic, ...io, ...requests],
    ["name", "running", "rx", "tx", "requests", "errors"],
  ),
  Containers: keep(
    [
      ["name", "Container"],
      ["project", "Project"],
      ["cpu", "CPU", pct],
      ["rss", "RAM", bytes],
      ...traffic,
      ...io,
      ["limit", "Limit", bytes],
      ["pids", "PIDs"],
      ["ports", "Published ports"],
      ["status", "Status"],
      ["service", "Service"],
      ["image", "Image"],
    ],
    ["name", "project", "cpu", "rss", "rx", "tx"],
  ),
  Requests: keep(
    [
      ["name", "Proxy log"],
      ["project", "Project"],
      ...requests,
      ["unknown", "Unparsed", fmt],
    ],
    ["name", "project", "requests", "success", "errors", "failures"],
  ),
  Network: keep(
    [
      ["name", "Interface"],
      ["up", "Up", (v) => (v == null ? "—" : v ? "Up" : "Down")],
      ["bytes_recv_rate", "Down/s", rate],
      ["bytes_sent_rate", "Up/s", rate],
      ...traffic,
      ["bytes_recv", "RX total", bytes],
      ["bytes_sent", "TX total", bytes],
      ["packets_recv", "RX packets", fmt],
      ["packets_sent", "TX packets", fmt],
      ["errin", "RX errors"],
      ["errout", "TX errors"],
      ["dropin", "RX drops"],
      ["dropout", "TX drops"],
      ["addresses", "Addresses"],
    ],
    ["name", "up", "bytes_recv_rate", "bytes_sent_rate", "bytes_recv", "bytes_sent"],
  ),
  Storage: keep(
    [
      ["mount", "Mount"],
      ["percent", "Used", pct],
      ["used", "Used space", bytes],
      ["free", "Free", bytes],
      ["total", "Capacity", bytes],
      ["device", "Device"],
      ["fs", "Format"],
    ],
    ["mount", "percent", "used", "free", "total"],
  ),
  Sensors: [
    ["sensor", "Sensor", sensorName],
    ["label", "Location", sensorLocation],
    ["current", "Current", temp],
    ["high", "High", temp],
    ["critical", "Critical", temp],
  ],
}

const EMPTY_MESSAGES: Record<TabName, [string, string]> = {
  Processes: ["No processes", "This machine did not return a process list."],
  Ports: ["No listening ports", "No TCP listeners or bound UDP sockets were reported."],
  Projects: ["No projects yet", "Compose containers and mapped proxy logs appear here."],
  Containers: ["No containers", "No Docker containers were reported by the accounting agent."],
  Requests: [
    "No request counters yet",
    "Configure proxy logs or a Docker gateway log mapping for this host. Counters appear after the next sample.",
  ],
  Network: ["No interfaces", "This machine did not return network interface counters."],
  Storage: ["No filesystems", "No mounted filesystems were reported."],
  Sensors: ["No temperature sensors", "This host does not report temperature sensors to the monitor account."],
}

function useMobileQuery() {
  const [matches, setMatches] = useState(() =>
    typeof matchMedia !== "undefined" ? matchMedia("(max-width: 700px)").matches : false,
  )
  useEffect(() => {
    const mq = matchMedia("(max-width: 700px)")
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  return matches
}

function machineStyle(h: { name?: string; system?: string | null; os?: string | null }) {
  const text = `${h.name || ""} ${h.system || h.os || ""}`.toLowerCase()
  if (/macbook|darwin|mac os|apple|ios/.test(text))
    return { icon: LaptopIcon, tone: "bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]", shape: "rounded-[50%_50%_50%_28%]" }
  if (/oracle/.test(text))
    return { icon: CloudIcon, tone: "bg-[var(--md-surface-container-highest)] text-primary", shape: "rounded-[50%_28%_50%_50%]" }
  if (/rah|clinic|health/.test(text))
    return { icon: HeartPulseIcon, tone: "bg-[var(--md-error-container)] text-[var(--md-on-error-container)]", shape: "rounded-[16px_50%_50%_50%]" }
  if (/proxy|vps|edge/.test(text))
    return { icon: GlobeIcon, tone: "bg-[color-mix(in_srgb,var(--md-primary)_20%,var(--md-surface-container-highest))] text-foreground", shape: "rounded-[16px_50%_50%_50%]" }
  if (/pixel|galaxy|iphone|android|phone/.test(text))
    return { icon: SmartphoneIcon, tone: "bg-[var(--md-surface-container-highest)] text-muted-foreground", shape: "rounded-[50%_50%_50%_28%]" }
  return { icon: ServerIcon, tone: "bg-secondary text-secondary-foreground", shape: "rounded-[30%]" }
}

function MachineGlyph({
  machine,
  size = "md",
  selected = false,
}: {
  machine: { name?: string; system?: string | null; os?: string | null }
  size?: "sm" | "md" | "lg"
  selected?: boolean
}) {
  const style = machineStyle(machine)
  const Icon = style.icon
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center transition-all duration-300",
        size === "sm" && "size-[26px] rounded-[9px]",
        size === "md" && "size-11",
        size === "lg" && "size-14",
        selected
          ? "rounded-full bg-primary-container text-on-primary-container"
          : cn(style.tone, size !== "sm" && style.shape),
      )}
    >
      <Icon className={cn(size === "sm" ? "size-3.5" : size === "lg" ? "size-7" : "size-[23px]")} />
    </span>
  )
}

function M3Select({
  label,
  value,
  onChange,
  options,
  ariaLabel,
  className,
  compact = false,
}: {
  label?: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  ariaLabel?: string
  className?: string
  compact?: boolean
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      {label ? (
        <span
          className={cn(
            "pl-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground",
            compact && "hidden sm:block",
          )}
        >
          {label}
        </span>
      ) : null}
      <Select value={value} onValueChange={(next) => {
        if (next == null || next === value) return
        pulse("selection")
        onChange(String(next))
      }}>
        <SelectTrigger
          aria-label={ariaLabel ?? label}
          className={cn(
            "w-full rounded-[var(--shape-xs)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-high)] px-3.5 text-sm font-medium text-foreground",
            compact ? "h-11" : "h-12",
          )}
        >
          <SelectValue>
            {(current) => options.find((option) => option.value === current)?.label ?? "Select"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="rounded-[var(--shape-md)] border-0 bg-[var(--md-surface-container-high)] p-1">
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="min-h-10 rounded-full px-2.5 text-sm"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function FleetCard({
  machine: h,
  selected,
  expanded,
  onSelect,
  onFocusCard,
}: {
  machine: FleetMachine
  selected: boolean
  expanded: boolean
  onSelect: () => void
  onFocusCard?: () => void
}) {
  const b = h.battery
  const batteryOk = b && b.percent != null
  const cpuAmount = h.online ? Math.max(0, Math.min(100, Number(h.cpu) || 0)) : 0
  const ramAmount = h.online ? Math.max(0, Math.min(100, Number(h.ram) || 0)) : 0
  const cores = h.cores ? `${h.cores} cores` : ""
  const system = (h.system || "").split(" ")[0]
  const aria = `${h.name}, ${h.online ? "online" : "unavailable"}, CPU ${pct(h.cpu)}, memory ${pct(h.ram)}${
    b && b.percent != null ? `, battery ${pct(b.percent)}` : ""
  }${selected ? ", selected" : ""}`
  return (
    <button
      type="button"
      data-host={h.name}
      aria-pressed={selected}
      aria-label={aria}
      onClick={onSelect}
      onFocus={onFocusCard}
      className={cn(
        "m3-state flex min-w-0 shrink-0 snap-center snap-always flex-col gap-2.5 rounded-[var(--shape-xl)] border border-transparent bg-[var(--md-surface-container)] p-3.5 text-left text-foreground transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        expanded && !selected && "min-h-[158px] flex-[0_0_178px] md:min-h-[172px] md:flex-[0_0_184px]",
        expanded && selected &&
          "min-h-[158px] flex-[0_0_min(270px,85%)] border-primary/55 bg-secondary text-secondary-foreground md:flex-[0_0_clamp(280px,27vw,320px)]",
        !expanded && "min-h-[172px] w-full",
        !expanded && selected && "border-primary bg-secondary text-secondary-foreground",
      )}
    >
      <span className="flex min-w-0 max-w-full items-center gap-2.5">
        <MachineGlyph machine={h} size={selected && expanded ? "lg" : "md"} selected={selected} />
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className={cn("truncate font-bold tracking-[-0.01em]", selected && expanded ? "text-base" : "text-[13.5px]")}>
            {h.name}
          </b>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 truncate text-[11.5px] leading-tight text-muted-foreground",
              selected && "text-inherit opacity-90",
            )}
          >
            <span
              className={cn(
                "size-[7px] shrink-0 rounded-full",
                h.online
                  ? "bg-[var(--md-ok)] shadow-[0_0_0_2.5px_color-mix(in_srgb,var(--md-ok)_20%,transparent)]"
                  : "bg-[var(--md-error)] shadow-[0_0_0_2.5px_color-mix(in_srgb,var(--md-error)_20%,transparent)]",
              )}
            />
            {h.online ? "Online" : "Unavailable"}
          </span>
        </span>
      </span>
      <span className="grid grid-cols-2 gap-2.5">
        {[
          ["CPU", h.cpu, cpuAmount],
          ["RAM", h.ram, ramAmount],
        ].map(([label, value, amount]) => (
          <span key={String(label)} className="flex min-w-0 flex-col gap-1">
            <span
              className={cn(
                "text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground",
                selected && "text-inherit opacity-90",
              )}
            >
              {label}
            </span>
            <b
              className={cn(
                "truncate font-mono font-semibold tracking-[-0.03em] text-foreground",
                selected && expanded ? "text-[16.5px] leading-none" : "text-sm leading-none",
                selected && "text-inherit",
              )}
            >
              {h.online ? pct(value as number | null | undefined) : "—"}
            </b>
            <span className="block h-1 overflow-hidden rounded-sm bg-current/15">
              <i
                className={cn("block h-full rounded-sm", selected ? "bg-current opacity-75" : "bg-primary")}
                style={{ width: `${amount}%` }}
              />
            </span>
          </span>
        ))}
      </span>
      <span className="mt-auto flex min-h-6 flex-wrap items-center gap-1.5">
        {batteryOk ? (
          <span
            title={batteryNote(b)}
            className={cn(
              "inline-flex h-6 items-center gap-1 rounded-lg bg-[var(--md-surface-container-high)] px-2 font-mono text-[10.5px] font-semibold text-muted-foreground",
              selected && "bg-current/12 text-inherit opacity-90",
            )}
          >
            {b.charging || b.power_plugged ? <BatteryChargingIcon className="size-3.5" /> : <BatteryIcon className="size-3.5" />}
            {pct(b.percent)}
          </span>
        ) : system ? (
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-lg bg-[var(--md-surface-container-high)] px-2 font-mono text-[10.5px] font-semibold text-muted-foreground",
              selected && "bg-current/12 text-inherit opacity-90",
            )}
          >
            {system}
          </span>
        ) : null}
        {cores ? (
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-lg bg-[var(--md-surface-container-high)] px-2 font-mono text-[10.5px] font-semibold text-muted-foreground",
              selected && "bg-current/12 text-inherit opacity-90",
            )}
          >
            {cores}
          </span>
        ) : null}
      </span>
    </button>
  )
}

function Tile({
  label,
  value,
  note,
  points,
  color,
  children,
  className,
}: {
  label: React.ReactNode
  value: string
  note: string
  points?: string
  color: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <Card className={cn("relative min-w-0 gap-0 overflow-hidden rounded-[20px] border-0 bg-[var(--md-surface-container-low)] px-4 pb-3.5 pt-[15px] shadow-none max-[700px]:rounded-[18px] max-[700px]:px-3 max-[700px]:py-3", className)}>
      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground [&_svg]:size-[15px]">
        {label}
      </span>
      <b className="mt-2 block truncate text-[clamp(18px,1.55vw,24px)] font-bold leading-[1.15] tracking-[-0.025em] text-foreground max-[700px]:text-[21px]">
        {value}
      </b>
      <span className="mt-1.5 block break-words text-xs leading-relaxed text-muted-foreground">{note}</span>
      {children}
      {points ? (
        <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true" className="mt-2.5 block h-[34px] w-full overflow-visible">
          <polyline
            fill="none"
            stroke={color}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            points={points}
          />
        </svg>
      ) : null}
    </Card>
  )
}

function UsageChart({
  ledger,
  metric,
  live,
}: {
  ledger: AnalyticsHistory
  metric: MetricKey
  live: AnalyticsReport
}) {
  const keys = metric.split(",")
  const http = keys[0] === "success"
  const resource = keys.length === 1
  const format = metric === "watts"
    ? (value: number | null | undefined) => value == null ? "—" : `${fmt(value)} W`
    : resource ? pct : http ? fmt : bytes
  const [active, setActive] = useState<number | null>(null)
  const { start, end, step, series, breakdown } = ledger
  const date = (t: number) =>
    new Date(t * 1000).toLocaleString(undefined, {
      ...(step >= 1800 ? { month: "short", day: "numeric" } : {}),
      hour: "2-digit",
      minute: "2-digit",
    })
  const full: HistorySeriesPoint[] = []
  for (let t = start; t <= end; t += step) {
    full.push(series.find((point) => point.at === t) || { at: t })
  }
  const first = full.findIndex((point) => keys.some((key) => point[key] != null))
  const hasData = first >= 0
  const timeline = hasData && first > 0 ? full.slice(first) : full
  const total = (key: string) =>
    series.some((point) => point[key] != null)
      ? series.reduce((sum, point) => sum + (Number(point[key]) || 0), 0)
      : null
  const max = resource
    ? 100
    : Math.max(1, ...series.map((point) => keys.reduce((sum, key) => sum + (Number(point[key]) || 0), 0)))
  const describe = (point: HistorySeriesPoint) =>
    `${date(point.at)} · ${keys.map((key) => `${TITLES[key]} ${format(point[key] as number | null | undefined)}`).join(" · ")}`
  const sum = http
    ? total("requests")
    : keys.some((key) => total(key) != null)
      ? keys.reduce((acc, key) => acc + (total(key) || 0), 0)
      : null
  const readings = series.map((point) => point[keys[0]]).filter((value) => value != null) as number[]
  const batteryPoints = keys[0] === "battery" ? series.filter((point) => point.battery != null) : []
  let batteryRate: { drain: boolean; value: number } | null = null
  if (batteryPoints.length > 1) {
    const delta = Number(batteryPoints.at(-1)!.battery) - Number(batteryPoints[0].battery)
    const hours = (batteryPoints.at(-1)!.at - batteryPoints[0].at) / 3600
    if (hours > 0) batteryRate = { drain: delta <= 0, value: Math.abs(delta / hours) }
  }
  const emptyText =
    keys[0] === "battery"
      ? "No battery readings for this host yet."
      : "No samples for this metric in this range."
  const started = hasData ? timeline[0].at : start
  const output = active != null && timeline[active] ? describe(timeline[active]) : sum == null || !hasData ? emptyText : describe(timeline.at(-1)!)
  const host = breakdown.find((row) => row.kind === "host")
  const data = live.data
  const parts = resource ? (metric === "watts" ? ["Battery discharge only. Charging and full batteries show 0 W."] : []) : [
    `Host sampled ${age(host?.duration)}`,
    `Interfaces ${data?.uplinks?.join(", ") || "unavailable"}`,
    `Host peak ${host?.peak != null ? `${fmt((Number(host.peak) * 8) / 1e6)} Mbit/s` : "—"}`,
    `Host average ${
      host?.duration && host.rx != null
        ? `${fmt(((Number(host.rx) + Number(host.tx || 0)) * 8) / Number(host.duration) / 1e6)} Mbit/s`
        : "—"
    }`,
    ...((data?.accounting?.issues as string[] | undefined) || []),
  ]
  if (hasData && first > 0) parts.push(`History starts ${date(full[first].at)}`)

  useEffect(() => setActive(null), [ledger, metric])

  return (
    <div className="mt-3.5">
      <div className="mb-2.5 flex flex-wrap items-end gap-x-5 gap-y-2.5">
        <div className="text-xs leading-tight text-muted-foreground">
          {resource ? (keys[0] === "battery" ? "Average charge" : metric === "watts" ? "Average drain" : "Average") : http ? "Requests" : "Total transferred"}
          <b className="mt-1 block font-mono text-lg font-semibold leading-none text-foreground">
            {format(resource && readings.length ? (sum ?? 0) / readings.length : sum)}
          </b>
        </div>
        {resource ? (
          <span
            className="border-l-[3px] pl-2.5 text-xs leading-tight text-muted-foreground"
            style={{ borderColor: "var(--an-accent)" }}
          >
            {TITLES[keys[0]]} · highest bucket
            <b className="mt-1 block font-mono text-lg font-semibold leading-none text-foreground">
              {format(readings.length ? Math.max(...readings) : null)}
            </b>
          </span>
        ) : (
          keys.map((key, index) => (
            <span
              key={key}
              className="border-l-[3px] pl-2.5 text-xs leading-tight text-muted-foreground"
              style={{ borderColor: COLORS[index] }}
            >
              {TITLES[key]}
              <b className="mt-1 block font-mono text-lg font-semibold leading-none text-foreground">
                {format(total(key))}
              </b>
            </span>
          ))
        )}
        {batteryRate ? (
          <div className="text-xs leading-tight text-muted-foreground">
            {batteryRate.drain ? "Drain" : "Gain"}
            <b className="mt-1 block font-mono text-lg font-semibold leading-none text-foreground">
              {fmt(batteryRate.value)}%/h
            </b>
          </div>
        ) : null}
        {keys[0] === "rx" && total("requests") != null ? (
          <div className="text-xs leading-tight text-muted-foreground">
            Requests
            <b className="mt-1 block font-mono text-lg font-semibold leading-none text-foreground">
              {fmt(total("requests"))}
            </b>
          </div>
        ) : null}
      </div>

      {hasData && metric === "watts" && readings.every(value => value === 0) ? (
        <div className="grid h-36 place-items-center rounded-[var(--shape-lg)] bg-[var(--md-surface-container)] text-sm">
          No battery drain recorded in this period
        </div>
      ) : hasData && metric === "watts" ? (
        <DrainChart points={timeline} onFocus={setActive} />
      ) : hasData ? (
        <div
          role="group"
          aria-label="Time buckets"
          className="flex h-[164px] items-end gap-[clamp(1px,0.3vw,4px)] rounded-t border-x-0 border-b-0 border-t-0 px-0.5 max-[700px]:h-[136px]"
          style={{
            background: "repeating-linear-gradient(to top, var(--md-outline-variant) 0 1px, transparent 1px 25%)",
          }}
        >
          {timeline.map((point, index) => (
            <button
              key={point.at}
              type="button"
              aria-label={describe(point)}
              onPointerOver={() => setActive(index)}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
              className={cn(
                "flex h-full min-w-0 flex-1 flex-col-reverse rounded-sm px-0 outline-none transition-colors hover:bg-primary/10 focus-visible:bg-primary/10",
                active === index && "bg-primary/15",
              )}
            >
              {keys.map((key, seriesIndex) => {
                const height = ((Number(point[key]) || 0) * 100) / max
                return (
                  <i
                    key={key}
                    className={cn("block w-full", height > 0 && "min-h-[2px]")}
                    style={{ background: COLORS[seriesIndex], height: `${height}%` }}
                  />
                )
              })}
            </button>
          ))}
        </div>
      ) : (
        <div className="grid h-[164px] place-items-center rounded-[12px] bg-[var(--md-surface-container)] p-4 text-center text-[13px] text-muted-foreground max-[700px]:h-[136px]">
          {emptyText}
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
        <span>{date(started)}</span>
        <span>{bucket(step)} buckets</span>
        <span>{date(end)}</span>
      </div>
      <output className="mt-2.5 block min-h-[1.8em] break-words font-mono text-xs leading-relaxed text-muted-foreground">
        {output}
      </output>
      <p className="mt-2.5 break-words text-xs leading-relaxed text-muted-foreground">{parts.join(" · ")}</p>
    </div>
  )
}

function StopDialog({
  target,
  onClose,
  onStopped,
}: {
  target: { machine: string; pid: number; started: number; row: Row } | null
  onClose: () => void
  onStopped: () => void
}) {
  const [signal, setSignal] = useState<"TERM" | "KILL">("TERM")
  const [password, setPassword] = useState("")
  const [denied, setDenied] = useState("")
  const [stopping, setStopping] = useState(false)

  useEffect(() => {
    if (target) {
      setSignal("TERM")
      setPassword("")
      setDenied("")
      setStopping(false)
    }
  }, [target])

  const label = target
    ? `${target.machine} · ${target.row.name || "process"} · PID ${target.row.pid}${
        target.row.username ? ` · ${target.row.username}` : ""
      }${target.row.port ? ` · ${target.row.protocol} ${target.row.address}:${target.row.port}` : ""}`
    : ""

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!target || stopping) return
    const payload: StopPayload = {
      machine: target.machine,
      pid: target.pid,
      started: target.started,
      signal,
      password,
    }
    setPassword("")
    setStopping(true)
    setDenied("")
    try {
      await api("/analytics/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      pulse("success")
      toast.success("Signal sent")
      onStopped()
      onClose()
    } catch (error) {
      pulse("error")
      setDenied(error instanceof Error ? error.message : "Could not stop the process.")
    } finally {
      setStopping(false)
    }
  }

  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open && !stopping) onClose() }}>
      <DialogContent
        showCloseButton={false}
        className="m3-picker-dialog"
      >
        <form onSubmit={submit} className="flex flex-col gap-2 p-5 pb-5">
          <DialogHeader className="flex-row items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-[22px] font-bold tracking-[-0.02em]">Stop process?</DialogTitle>
              <DialogDescription className="sr-only">Confirm stopping a process with a machine password.</DialogDescription>
            </div>
            <Button
              type="button"
              variant="text"
              size="icon"
              aria-label="Close"
              disabled={stopping}
              onClick={onClose}
              className="-mr-2 -mt-2"
            >
              <XIcon />
            </Button>
          </DialogHeader>
          <p className="break-words rounded-[14px] bg-[var(--md-surface-container)] px-3.5 py-3 font-mono text-xs leading-relaxed text-foreground">
            {label}
          </p>
          <p className="my-2 text-[13px] leading-relaxed text-muted-foreground">
            This closes every socket the process owns. A supervisor may restart it. Enter a fresh machine password to
            authorize the signal; it is not stored.
          </p>
          <M3Select
            label="Signal"
            value={signal}
            onChange={(value) => setSignal(value as "TERM" | "KILL")}
            options={[
              { value: "TERM", label: "SIGTERM · Request shutdown" },
              { value: "KILL", label: "SIGKILL · Force stop, unsaved data may be lost" },
            ]}
          />
          <TextField
            id="stop-password"
            label="Machine sudo password"
            type="password"
            autoComplete="off"
            required
            disabled={stopping}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-3"
          />
          <p role="alert" className="min-h-[1.2em] text-[12.5px] text-[var(--md-error)]">
            {denied}
          </p>
          <div className="mt-2 flex flex-row-reverse flex-wrap justify-end gap-2 max-[700px]:[&>button]:flex-1">
            <Button type="submit" variant="danger" disabled={stopping}>
              {stopping ? <MiniLoader /> : null}
              {stopping ? "Stopping…" : "Stop process"}
            </Button>
            <Button type="button" variant="text" disabled={stopping} onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AnalyticsPage() {
  const queryClient = useQueryClient()
  const isMobile = useMobileQuery()
  const [machineChoice, setMachineChoice] = useState("")
  const [paused, setPaused] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [period, setPeriod] = useState<Period>("1h")
  const [metric, setMetric] = useState<MetricKey>("rx,tx")
  const [scope, setScope] = useState<Scope>({ kind: "host", name: "" })
  const [tab, setTab] = useState<TabName>("Processes")
  const [sort, setSort] = useState("cpu")
  const [desc, setDesc] = useState(true)
  const [filter, setFilter] = useState("")
  const [fleetAll, setFleetAll] = useState(false)
  const [target, setTarget] = useState<{ machine: string; pid: number; started: number; row: Row } | null>(null)
  const fleetRef = useRef<HTMLDivElement>(null)
  const centerTimer = useRef<number | null>(null)

  const reportQuery = useQuery({
    queryKey: ["analytics-report", machineChoice],
    queryFn: () =>
      api<AnalyticsReport>(
        `/analytics?${new URLSearchParams(machineChoice ? { machine: machineChoice } : {})}`,
      ),
    placeholderData: keepPreviousData,
    refetchInterval: paused || !!target ? false : 5000,
    refetchOnWindowFocus: false,
    retry: false,
  })

  const live = reportQuery.data
  const selected = live?.selected ?? ""
  const data = live?.data ?? null

  const historyQuery = useQuery({
    queryKey: ["analytics-history", selected, period, scope.kind, scope.name],
    queryFn: () =>
      api<AnalyticsHistory>(
        `/analytics/history?${new URLSearchParams({
          machine: selected,
          period,
          kind: scope.kind,
          name: scope.name,
        })}`,
      ),
    enabled: !!selected,
    refetchInterval: paused || !!target ? false : 5000,
    refetchOnWindowFocus: false,
    retry: false,
  })
  const ledger = historyQuery.data

  useEffect(() => {
    if (live?.selected && machineChoice && live.selected !== machineChoice) return
  }, [live?.selected, machineChoice])

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden && !paused && !target) {
        void reportQuery.refetch()
        if (selected) void historyQuery.refetch()
      }
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [paused, target, selected, reportQuery, historyQuery])

  const detailLoading = reportQuery.isFetching && !!machineChoice && live?.selected !== machineChoice
  const initialLoading = reportQuery.isPending && !live
  const problem =
    (reportQuery.isError && (reportQuery.error as Error).message) ||
    (data?.storage_error ? "Cannot write history. Check database permissions." : "") ||
    (historyQuery.isError ? (historyQuery.error as Error).message : "") ||
    live?.warning ||
    ""

  const stampLoading = initialLoading || detailLoading || refreshing
  const stampText = stampLoading
    ? initialLoading
      ? "Reading machines…"
      : detailLoading
        ? "Reading machine…"
        : "Refreshing…"
    : reportQuery.isError && !live
      ? "Refresh failed"
      : data
        ? `${paused ? "Paused" : "Live"} · sampled ${new Date(data.at * 1000).toLocaleTimeString()}`
        : "No live metrics. Check the host connection."

  async function refreshNow() {
    if (refreshing) return
    setRefreshing(true)
    try {
      const started = Date.now()
      await Promise.all([
        reportQuery.refetch(),
        selected ? historyQuery.refetch() : Promise.resolve(),
      ])
      const remaining = 600 - (Date.now() - started)
      if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining))
    } finally {
      setRefreshing(false)
    }
  }

  function togglePause() {
    pulse("selection")
    const next = !paused
    setPaused(next)
    if (!next) {
      void reportQuery.refetch()
      if (selected) void historyQuery.refetch()
    }
  }

  function selectMachine(name: string) {
    if (!live || !live.fleet.some((item) => item.name === name) || name === selected) return
    pulse("selection")
    setMachineChoice(name)
    setScope({ kind: "host", name: "" })
    setFleetAll(false)
  }

  function stepMachine(delta: number) {
    const names = monitored.map((item) => item.name)
    if (names.length < 2) return
    const index = Math.max(0, names.indexOf(selected))
    selectMachine(names[(index + delta + names.length) % names.length])
  }

  const monitored = useMemo(() => (live?.fleet ?? []).filter((item) => item.monitored), [live?.fleet])
  const other = useMemo(() => (live?.fleet ?? []).filter((item) => !item.monitored), [live?.fleet])

  useEffect(() => {
    if (fleetAll) return
    const move = (smooth: boolean) => {
      const container = fleetRef.current
      if (!container) return
      const card = Array.from(container.querySelectorAll<HTMLElement>("[data-host]")).find(
        (element) => element.dataset.host === selected,
      )
      if (!card) return
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth)
      const targetLeft = Math.max(
        0,
        Math.min(maxScroll, card.offsetLeft - (container.clientWidth - card.offsetWidth) / 2),
      )
      if (Math.abs(container.scrollLeft - targetLeft) <= 1) return
      const reduce = document.documentElement.dataset.mdMotion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches
      container.scrollTo({ left: targetLeft, behavior: smooth && !reduce ? "smooth" : "auto" })
    }
    const frame = requestAnimationFrame(() => move(false))
    if (centerTimer.current) window.clearTimeout(centerTimer.current)
    if (selected) {
      centerTimer.current = window.setTimeout(() => move(true), 400)
    }
    return () => {
      cancelAnimationFrame(frame)
      if (centerTimer.current) window.clearTimeout(centerTimer.current)
    }
  }, [selected, monitored.length, fleetAll])

  function selectTab(next: TabName) {
    if (next === tab) return
    pulse("selection")
    setTab(next)
    setSort(TAB_DEFAULTS[next])
    setDesc(next !== "Ports")
    setFilter("")
  }

  const rows: Row[] = useMemo(() => {
    if (!data) return []
    const stats = data.accounting
    const containers = (stats?.containers || []) as Row[]
    const breakdown = ledger?.breakdown || []
    const kindRows = (kind: string) => breakdown.filter((row) => row.kind === kind)
    const merge = (kind: string, current: Row[]) => {
      const map = new Map<string, Row>(kindRows(kind).map((row) => [String(row.name), row as Row]))
      for (const row of current) map.set(String(row.name), { ...(map.get(String(row.name)) || {}), ...row })
      return [...map.values()]
    }
    const processes = new Map((data.processes || []).map((process) => [process.pid, process]))
    const projects = [...new Set(containers.map((container) => String(container.project)))].map((name) => ({
      name,
      running: containers.filter((container) => String(container.project) === name).length,
    }))
    switch (tab) {
      case "Processes":
        return data.processes || []
      case "Ports":
        return (data.ports || []).map((port) => ({ ...(processes.get(port.pid) || {}), ...port }))
      case "Projects":
        return merge("project", projects)
      case "Containers":
        return merge("container", containers)
      case "Requests":
        return kindRows("proxy") as Row[]
      case "Network":
        return merge("interface", (data.networks || []) as Row[])
      case "Storage":
        return (data.disks || []) as Row[]
      case "Sensors":
        return (data.temperatures || []) as Row[]
      default:
        return []
    }
  }, [data, ledger?.breakdown, tab])

  const tableConfig = useMemo(() => {
    let cols = COLUMNS[tab].filter(
      ([key]) => key !== "stop" || (live?.control && location.protocol === "https:"),
    )
    if (tab === "Sensors") {
      const hasHigh = rows.some((row) => row.high != null)
      const hasCritical = rows.some((row) => row.critical != null)
      cols = cols.filter(([key]) => (key !== "high" || hasHigh) && (key !== "critical" || hasCritical))
    }
    const sortCols = cols.filter(([key, , , wide]) => key !== "stop" && !(isMobile && wide))
    let nextSort = sort
    if (!sortCols.some(([key]) => key === sort)) {
      nextSort = sortCols.some(([key]) => key === TAB_DEFAULTS[tab])
        ? TAB_DEFAULTS[tab]
        : sortCols[0]?.[0] || sort
    }
    const clean = filter.trim().toLowerCase()
    const visible = rows.filter((row) =>
      cols.some(([key]) =>
        String(row[key] ?? "")
          .toLowerCase()
          .includes(clean),
      ),
    )
    const empty = clean
      ? ["No matches", "Try a shorter filter or clear the search."]
      : EMPTY_MESSAGES[tab]
    const columns = sortCols.map(([key]) => ({
      id: key,
      accessorFn: (row: Row) => row[key] ?? undefined,
      sortUndefined: "last" as const,
      sortingFn: "alphanumeric" as const,
    }))
    return { cols, sortCols, nextSort, visible, columns, empty }
  }, [live?.control, rows, tab, sort, filter, isMobile])

  const table = useReactTable({
    data: tableConfig.visible,
    columns: tableConfig.columns,
    state: { sorting: [{ id: tableConfig.nextSort, desc }] },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    autoResetPageIndex: false,
  })
  const visible = table.getRowModel().rows.map(row => row.original)
  const max = Math.max(1, ...visible.map(row => Number(row[tableConfig.nextSort]) || 0))
  const tableModel = { ...tableConfig, visible, max }

  useEffect(() => {
    if (tableModel && tableModel.nextSort !== sort) setSort(tableModel.nextSort)
  }, [tableModel, sort])

  const hints: Record<TabName, string> = {
    Processes: `CPU per core can exceed 100%. RSS is resident memory. ${
      live?.control ? "Stop affects every socket owned by the process." : "Read only. Control needs an enrolled SSH machine, HTTPS and a configured credential."
    }`,
    Ports: `TCP listeners and bound UDP sockets. ${
      data?.partial ? "Permissions may hide sockets and owners. " : ""
    }${
      live?.control ? "Stop affects every socket owned by the process." : "Read only. Control needs an enrolled SSH machine, HTTPS and a configured credential."
    }`,
    Projects: "Select a project to chart it. Docker traffic includes internal transfers. Request counts use proxy and gateway log mappings.",
    Containers: "Select a container for range totals. CPU and RAM are live. Shared network namespaces may lack separate counters.",
    Requests: "Select a log for HTTP status counts. Proxy and gateway logs count each request once.",
    Network: "Select an interface to chart it. RX and TX totals are OS counters since interface startup.",
    Sensors: "Temperatures reported by this host. Macs expose battery sensors.",
    Storage: "Mounted filesystems can share the same physical space.",
  }

  function drill(row: Row) {
    const kind = KINDS[tab]
    if (!kind) return
    setScope({ kind, name: String(row.name) })
    if (tab === "Requests") setMetric("success,redirects,errors,failures")
    else setMetric("rx,tx")
    document.getElementById("ledger")?.scrollIntoView({ block: "center" })
  }

  const battery = data?.battery && data.battery.percent != null ? data.battery : null
  const tiles: React.ReactNode[] = []
  if (data) {
    const mem = data.memory || {}
    const point = live?.history?.at(-1) || {}
    const defs: { label: string; key: string; format: (v: any) => string; note: string; fixedMax?: number }[] = [
      { label: "CPU", key: "cpu", format: pct, note: `${data.processes?.length ?? 0} processes`, fixedMax: 100 },
      { label: "Memory", key: "ram", format: pct, note: `${bytes((mem.total || 0) - (mem.available || 0))} / ${bytes(mem.total)}`, fixedMax: 100 },
      { label: "Download", key: "bytes_recv", format: rate, note: "Selected interfaces" },
      { label: "Upload", key: "bytes_sent", format: rate, note: "Selected interfaces" },
      { label: "Disk read", key: "read_bytes", format: rate, note: `${bytes(data.io?.read_bytes)} total` },
      { label: "Disk write", key: "write_bytes", format: rate, note: `${bytes(data.io?.write_bytes)} total` },
    ]
    defs.forEach((tile, index) => {
      const values = (live?.history || []).map((p) => p[tile.key])
      const max = tile.fixedMax || Math.max(1, ...values.filter((v) => v != null).map(Number))
      const points = values
        .map((value, j) =>
          value == null ? "" : `${(100 * j) / Math.max(1, values.length - 1)},${32 - (31 * Number(value)) / max}`,
        )
        .filter(Boolean)
        .join(" ")
      tiles.push(
        <Tile
          key={tile.key}
          label={tile.label}
          value={tile.format(point[tile.key])}
          note={tile.note}
          points={points}
          color={COLORS[index % 3]}
        />,
      )
    })
    if (battery) {
      const value = Math.max(0, Math.min(100, Number(battery.percent) || 0))
      const batteryHistory = (live?.history || []).map((p) => (typeof p.battery === "number" ? p.battery : null))
      const batteryPoints = batteryHistory
        .map((v, j) =>
          v == null ? "" : `${(100 * j) / Math.max(1, batteryHistory.length - 1)},${32 - (31 * v) / 100}`,
        )
        .filter(Boolean)
        .join(" ")
      const spark = batteryPoints && batteryHistory.filter((v) => v != null).length > 1 ? batteryPoints : undefined
      tiles.push(
        <Tile
          key="battery"
          className="max-[700px]:col-span-2"
          label={
            <>
              {battery.charging || battery.power_plugged ? <BatteryChargingIcon /> : <BatteryIcon />}
              Battery
            </>
          }
          value={pct(battery.percent)}
          note={batteryNote(battery)}
          points={spark}
          color={battery.charging ? "var(--an-accent)" : "var(--an-mint)"}
        >
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--md-surface-container-highest)]"
            role="img"
            aria-label={`Battery ${pct(battery.percent)}`}
          >
            <span
              className="block h-full min-w-2 rounded-full transition-[width] duration-500"
              style={{ width: `${value}%`, background: batteryColor(value) }}
            />
          </div>
        </Tile>,
      )
    }
  }

  return (
    <>
      {detailLoading ? (
        <div className="fixed inset-x-0 top-[calc(var(--appbar-h)+var(--safe-top))] z-50 md:top-0">
          <div className="m3-linear-progress rounded-none" />
        </div>
      ) : null}

      <section className="flex flex-wrap items-end justify-between gap-x-5 gap-y-3 px-1 pb-3 pt-1 max-[600px]:items-stretch md:pt-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="m3-display text-[clamp(1.75rem,6vw,2.25rem)] font-extrabold tracking-[-0.035em]">
            Analytics
          </h1>
          <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-[12.5px] leading-tight text-muted-foreground">
            {stampText}
          </span>
        </div>
        <div className="flex gap-2 max-[600px]:[&>button]:size-11 max-[600px]:[&>button]:p-0">
          <Button
            variant="outlined"
            aria-pressed={paused}
            aria-label={paused ? "Resume live view" : "Pause live view"}
            onClick={togglePause}
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
            <span className="max-[600px]:hidden">{paused ? "Resume" : "Pause"}</span>
          </Button>
          <Button variant="tonal" aria-label="Refresh" onClick={refreshNow} disabled={refreshing}>
            {refreshing ? <MiniLoader /> : <RefreshCwIcon />}
            <span className="max-[600px]:hidden">Refresh</span>
          </Button>
        </div>
      </section>

      {problem ? (
        <div
          role="alert"
          className="mb-3 rounded-[16px] bg-[var(--md-error-container)] px-4 py-3 text-[13px] leading-relaxed text-[var(--md-on-error-container)]"
        >
          {problem}
        </div>
      ) : null}

      {initialLoading ? (
        <PageLoading label="Loading analytics" />
      ) : !live ? (
        <Card className="items-center gap-3 rounded-[var(--shape-xl)] border-0 bg-[var(--md-surface-container-low)] p-8 text-center shadow-none">
          <TriangleAlertIcon className="size-8 text-[var(--md-error)]" />
          <div className="text-lg font-semibold">Could not read analytics</div>
          <p className="text-sm text-muted-foreground">{problem || "Check the host connection."}</p>
          <Button variant="tonal" onClick={() => reportQuery.refetch()}>
            <RefreshCwIcon />
            Retry
          </Button>
        </Card>
      ) : (
        <>
          <section aria-labelledby="fleetTitle" hidden={monitored.length === 0} className="mb-2.5">
            <div className="mx-0.5 mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div className="flex items-center gap-2">
                <h2 id="fleetTitle" className="text-lg font-bold tracking-[-0.015em]">
                  Machines
                </h2>
                <Badge variant="secondary" className="h-6 min-w-6 rounded-full px-2 font-mono text-xs font-semibold">
                  {monitored.length}
                </Badge>
              </div>
              {monitored.length > 1 ? (
                <div className="ml-auto flex items-center gap-1.5">
                  {!fleetAll ? (
                    <>
                      <Button
                        variant="text"
                        size="icon"
                        aria-label="Previous machine"
                        onClick={() => stepMachine(-1)}
                        className="size-11 rounded-full"
                      >
                        <ChevronLeftIcon />
                      </Button>
                      <Button
                        variant="text"
                        size="icon"
                        aria-label="Next machine"
                        onClick={() => stepMachine(1)}
                        className="size-11 rounded-full"
                      >
                        <ChevronRightIcon />
                      </Button>
                    </>
                  ) : null}
                  <Button
                    variant="text"
                    aria-expanded={fleetAll}
                    onClick={() => setFleetAll((value) => !value)}
                    className="h-11 rounded-[13px] px-2.5 text-[12.5px]"
                  >
                    {fleetAll ? "Show carousel" : "Show all"}
                  </Button>
                </div>
              ) : null}
            </div>
            {!fleetAll ? (
              <>
                <div
                  ref={fleetRef}
                  role="region"
                  aria-roledescription="carousel"
                  aria-label="Machines"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
                    const cards = Array.from(fleetRef.current?.querySelectorAll<HTMLElement>("[data-host]") || [])
                    const current = cards.indexOf(document.activeElement?.closest?.("[data-host]") as HTMLElement)
                    if (current < 0) return
                    event.preventDefault()
                    let next = current
                    if (event.key === "ArrowLeft") next = (current - 1 + cards.length) % cards.length
                    else if (event.key === "ArrowRight") next = (current + 1) % cards.length
                    else if (event.key === "Home") next = 0
                    else next = cards.length - 1
                    cards[next].focus({ preventScroll: true })
                    selectMachine(cards[next].dataset.host || "")
                  }}
                  className="no-scrollbar relative -mx-1 flex snap-x snap-mandatory items-stretch gap-2 overflow-x-auto overscroll-x-contain px-1 py-2"
                >
                  {monitored.map((machine) => (
                    <FleetCard
                      key={machine.name}
                      machine={machine}
                      selected={machine.name === selected}
                      expanded
                      onSelect={() => selectMachine(machine.name)}
                    />
                  ))}
                </div>
                {monitored.length > 1 ? (
                  <div className="mt-0.5 flex min-h-[18px] items-center justify-center gap-0.5" role="group" aria-label="Select machine">
                    {monitored.map((machine) => {
                      const active = machine.name === selected
                      return (
                        <button
                          key={machine.name}
                          type="button"
                          aria-label={`Select ${machine.name}`}
                          aria-current={active ? "true" : undefined}
                          onClick={() => selectMachine(machine.name)}
                          className={cn(
                            "grid h-[18px] place-items-center rounded-full transition-all duration-200",
                            active ? "w-8" : "w-[18px]",
                          )}
                        >
                          <span
                            className={cn(
                              "block h-[7px] rounded-full transition-all duration-200",
                              active ? "w-5 bg-primary" : "w-[7px] bg-[var(--md-outline-variant)]",
                            )}
                          />
                        </button>
                      )
                    })}
                  </div>
                ) : null}
              </>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {monitored.map((machine) => (
                  <FleetCard
                    key={machine.name}
                    machine={machine}
                    selected={machine.name === selected}
                    expanded={false}
                    onSelect={() => selectMachine(machine.name)}
                  />
                ))}
              </div>
            )}
          </section>

          {other.length > 0 ? (
            <details className="mb-2 rounded-[20px] bg-[var(--md-surface-container-low)] px-4 py-3 open:pb-4">
              <summary className="cursor-pointer list-none text-[13px] text-muted-foreground marker:hidden">
                Other Tailscale devices · {other.length}
              </summary>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {other.map((machine) => (
                  <div key={machine.name} className="flex min-w-0 items-center gap-2.5">
                    <MachineGlyph machine={{ name: machine.name, os: machine.os }} size="sm" />
                    <span className="min-w-0">
                      <b className="block truncate text-sm font-semibold">{machine.name}</b>
                      <small className="block truncate text-xs text-muted-foreground">
                        {[machine.online ? "Online" : "Offline", machine.os, machine.address, machine.last]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                  </div>
                ))}
              </div>
            </details>
          ) : null}

          {detailLoading ? (
            <div aria-busy="true" className="min-h-[320px]" />
          ) : (
            <>
              {data ? (
                <section className="flex flex-col gap-2" hidden={!data}>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-1 text-xs leading-relaxed text-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <MachineGlyph machine={{ name: selected || data.host, system: data.system }} size="sm" />
                      <strong className="font-semibold">{data.host}</strong>
                    </span>
                    {[
                      data.system,
                      `Up ${age(data.at - data.boot)}`,
                      `Load ${(data.load || []).map(fmt).join(" / ")}`,
                    ]
                      .filter(Boolean)
                      .map((bit, index) => (
                        <span key={`${bit}-${index}`} className="text-muted-foreground">
                          {bit}
                        </span>
                      ))}
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-2 max-[700px]:grid-cols-2 max-[700px]:gap-1.5">
                    {tiles}
                  </div>
                  <details className="min-w-0 rounded-[20px] bg-[var(--md-surface-container-low)] px-4 py-3.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2.5 text-[13px] leading-relaxed text-muted-foreground [&::-webkit-details-marker]:hidden">
                      <span>
                        Per-core CPU, memory &amp; power · {bytes(data.memory?.available)} available · Swap{" "}
                        {bytes(data.swap?.used)} / {bytes(data.swap?.total)}
                      </span>
                      <ChevronDownIcon className="size-4 shrink-0 transition-transform [[open]&]:rotate-180" />
                    </summary>
                    <div className="mt-3.5 grid gap-3.5">
                      {(data.cores || []).length > 0 ? (
                        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] gap-x-4 gap-y-2 font-mono text-xs">
                          {(data.cores || []).map((core, index) => (
                            <div key={index} className="flex min-w-0 items-center gap-2">
                              <span className="w-[46px] shrink-0 text-muted-foreground">CPU {index}</span>
                              <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--md-surface-container-highest)]">
                                <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, core ?? 0))}%` }} />
                              </span>
                              <span className="w-12 shrink-0 text-right">{pct(core)}</span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-2.5">
                        {data.memory ? (
                          <section className="min-w-0 rounded-[16px] bg-[var(--md-surface-container)] p-4">
                            <h3 className="m-0 mb-2.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                              Memory
                            </h3>
                            <dl className="grid grid-cols-2 gap-x-3.5 gap-y-2">
                              {["used", "free", "cached", "buffers", "active", "inactive", "wired", "shared"]
                                .filter((key) => data.memory && key in data.memory)
                                .map((key) => (
                                  <div key={key} className="min-w-0">
                                    <dt className="text-[11px] capitalize text-muted-foreground">{key}</dt>
                                    <dd className="mt-0.5 break-words font-mono text-xs">{bytes(data.memory?.[key])}</dd>
                                  </div>
                                ))}
                            </dl>
                          </section>
                        ) : null}
                        {battery ? (
                          <section className="min-w-0 rounded-[16px] bg-[var(--md-surface-container)] p-4">
                            <h3 className="m-0 mb-2.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                              Power
                            </h3>
                            <dl className="grid grid-cols-2 gap-x-3.5 gap-y-2">
                              {[
                                ["Charge", pct(battery.percent)],
                                ["State", batteryState(battery)],
                                ["Time left", !battery.power_plugged && (battery.secsleft ?? 0) > 0 ? clock(battery.secsleft) : "—"],
                                ["Temperature", battery.temperature != null ? `${fmt(battery.temperature)} °C` : "—"],
                                ["Voltage", battery.voltage != null ? `${fmt(battery.voltage)} V` : "—"],
                                ["Cycles", battery.cycles != null ? fmt(battery.cycles) : "—"],
                              ].map(([key, value]) => (
                                <div key={key} className="min-w-0">
                                  <dt className="text-[11px] text-muted-foreground">{key}</dt>
                                  <dd className="mt-0.5 break-words font-mono text-xs">{value}</dd>
                                </div>
                              ))}
                            </dl>
                          </section>
                        ) : null}
                      </div>
                    </div>
                  </details>
                </section>
              ) : null}

              {selected && historyQuery.isPending ? (
                <div aria-busy="true" aria-label="Loading history" className="mt-3 min-h-[380px] rounded-[var(--shape-xl)] bg-[var(--md-surface-container-low)]" />
              ) : null}

              {selected && ledger ? (
                <>
                  <section id="ledger" className="mt-3 rounded-[var(--shape-xl)] bg-[var(--md-surface-container-low)] p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="m-0 text-xl font-bold tracking-[-0.02em]">Usage</h2>
                        {scope.kind !== "host" ? (
                          <button
                            type="button"
                            onClick={() => setScope({ kind: "host", name: "" })}
                            className="m3-state inline-flex h-8 max-w-full items-center gap-1 truncate rounded-lg bg-secondary px-2.5 text-xs font-semibold text-secondary-foreground"
                            aria-label={`Clear ${scope.name} scope`}
                          >
                            {scope.name} ×
                          </button>
                        ) : null}
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 max-[365px]:grid-cols-1 md:w-auto">
                        <M3Select
                          label="Metric"
                          value={metric}
                          onChange={(value) => {
                            const next = value as MetricKey
                            setMetric(next)
                            if ((next === "cpu" || next === "ram" || next === "battery" || next === "watts") && scope.kind !== "host") {
                              setScope({ kind: "host", name: "" })
                            }
                          }}
                          className="md:w-44"
                          options={[
                            { value: "rx,tx", label: "Network" },
                            { value: "read,write", label: "Disk I/O" },
                            { value: "success,redirects,errors,failures", label: "HTTP status" },
                            { value: "cpu", label: "Host CPU" },
                            { value: "ram", label: "Host memory" },
                            { value: "battery", label: "Battery charge" },
                            { value: "watts", label: "Battery drain" },
                          ]}
                        />
                        <M3Select
                          label="Time range"
                          value={period}
                          onChange={(value) => setPeriod(value as Period)}
                          className="md:w-44"
                          options={[
                            { value: "1h", label: "Last hour" },
                            { value: "24h", label: "Last 24 hours" },
                            { value: "7d", label: "Last 7 days" },
                          ]}
                        />
                      </div>
                    </div>
                    <UsageChart ledger={ledger} metric={metric} live={live} />
                  </section>

                  <section id="explore" className="mt-3 flex flex-col gap-3 rounded-[var(--shape-xl)] bg-[var(--md-surface-container-low)] p-4">
                    <Tabs value={tab} onValueChange={(value) => selectTab(value as TabName)} className="m3-tab-scope gap-0">
                      <TabsList variant="line" className="m3-tab-list">
                        {TABS.map((name) => {
                          const Icon = TAB_ICONS[name]
                          return (
                            <TabsTrigger key={name} value={name} className="m3-tab">
                              <Icon className="size-4" />
                              {name}
                            </TabsTrigger>
                          )
                        })}
                      </TabsList>
                    </Tabs>

                    <div className="flex flex-wrap items-center gap-2.5 max-[700px]:gap-2">
                      <label className="relative min-w-[180px] flex-1 max-[700px]:order-1 max-[700px]:w-full max-[700px]:flex-none max-[700px]:basis-full">
                        <span className="sr-only">Filter rows</span>
                        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="search"
                          data-search-shortcut=""
                          value={filter}
                          onChange={(event) => setFilter(event.target.value)}
                          placeholder="Filter rows"
                          aria-label="Filter rows"
                          autoComplete="off"
                          spellCheck={false}
                          className="h-12 w-full rounded-[var(--shape-md)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-high)] pl-10 pr-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                      </label>
                      <M3Select
                        label="Sort by"
                        compact
                        value={tableModel?.nextSort ?? sort}
                        onChange={(value) => {
                          setSort(value)
                          setDesc(true)
                        }}
                        className="w-[140px] max-[700px]:order-2 max-[700px]:flex-1"
                        options={(tableModel?.sortCols || []).map(([key, label]) => ({ value: key, label }))}
                      />
                      {isMobile ? (
                        <Button
                          variant="outlined"
                          size="icon"
                          aria-label={desc ? "Sort descending" : "Sort ascending"}
                          className="size-11 rounded-full max-[700px]:order-3"
                          onClick={() => setDesc((value) => !value)}
                        >
                          {desc ? <ArrowDownIcon /> : <ArrowUpIcon />}
                        </Button>
                      ) : (
                        <Button
                          variant="outlined"
                          size="icon"
                          aria-label={desc ? "Sort descending" : "Sort ascending"}
                          className="size-12 rounded-[13px] max-[700px]:order-3"
                          onClick={() => setDesc((value) => !value)}
                        >
                          {desc ? <ArrowDownIcon /> : <ArrowUpIcon />}
                        </Button>
                      )}
                      <span className="ml-auto rounded-full bg-secondary px-3 py-2 font-mono text-xs font-semibold text-secondary-foreground max-[700px]:order-4 max-[700px]:ml-0">
                        <span className="max-sm:hidden">
                          {tableModel?.visible.length ?? 0} of {rows.length} rows
                        </span>
                        <span className="sm:hidden">
                          {tableModel?.visible.length ?? 0} / {rows.length}
                        </span>
                      </span>
                    </div>
                    <p className="m-0 text-xs leading-relaxed text-muted-foreground">{hints[tab]}</p>

                    {tableModel && tableModel.visible.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 rounded-[14px] bg-[var(--md-surface-container)] px-4 py-8 text-center text-muted-foreground">
                        <div className="text-sm font-semibold text-foreground">{tableModel.empty[0]}</div>
                        <p className="max-w-[380px] text-xs leading-relaxed">{tableModel.empty[1]}</p>
                      </div>
                    ) : tableModel && isMobile ? (
                      <div className="flex max-h-[62dvh] min-h-[120px] flex-col gap-2 overflow-y-auto overscroll-contain rounded-[14px] bg-[var(--md-surface-container)] p-2">
                        {tableModel.visible.map((row, index) => {
                          const secs = row.seconds
                          return (
                            <Card
                              key={index}
                              className="shrink-0 gap-3 rounded-[18px] border-0 bg-[var(--md-surface-container)] p-3.5 shadow-none"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                {tableModel.cols
                                  .filter(([key]) => key === PRIMARY_COLUMN[tab])
                                  .map(([key, , format]) => {
                                    const raw = row[key]
                                    const value = format ? format(raw) : String(raw ?? "—")
                                    const drillable = key === "name" && KINDS[tab]
                                    return drillable ? (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => drill(row)}
                                        className="text-left text-base font-semibold text-primary underline decoration-primary/35 underline-offset-2"
                                      >
                                        {value}
                                      </button>
                                    ) : (
                                      <span key={key} className="text-base font-semibold text-foreground">
                                        {tab === "Sensors" && key === "sensor" ? value : value}
                                      </span>
                                    )
                                  })}
                                {tableModel.cols.some(([key]) => key === "stop") && row.allowed ? (
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    onClick={() =>
                                      setTarget({
                                        machine: selected,
                                        pid: Number(row.pid),
                                        started: Number(row.create_time),
                                        row: row as Row,
                                      })
                                    }
                                  >
                                    Stop
                                  </Button>
                                ) : null}
                              </div>
                              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                                {tableModel.cols
                                  .filter(([key, , , wide]) => !wide && key !== PRIMARY_COLUMN[tab] && key !== "stop")
                                  .map(([key, label, format]) => {
                                    const raw = row[key]
                                    const value = format ? format(raw) : String(raw ?? "—")
                                    return (
                                      <div key={key} className="min-w-0">
                                        <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                                          {label}
                                        </div>
                                        <div
                                          className={cn(
                                            "mt-0.5 break-words font-mono text-[12.5px] text-foreground",
                                            tab === "Sensors" && key === "current" && "text-[13px] font-semibold text-primary",
                                            secs != null && key === "cpu" && "text-foreground",
                                          )}
                                        >
                                          {value}
                                        </div>
                                      </div>
                                    )
                                  })}
                              </div>
                            </Card>
                          )
                        })}
                      </div>
                    ) : tableModel ? (
                      <div className="max-h-[640px] overflow-auto rounded-[14px] bg-[var(--md-surface-container)]">
                        <table className="w-full border-collapse text-left font-mono text-xs [&_td]:border-b [&_td]:border-[var(--md-outline-variant)] [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-middle [&_tbody_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-primary/5 [&_th]:sticky [&_th]:top-0 [&_th]:z-[2] [&_th]:border-b [&_th]:border-[var(--md-outline-variant)] [&_th]:bg-[var(--md-surface-container-high)] [&_th]:p-0 [&_th]:text-left">
                          <thead>
                            <tr>
                              {tableModel.cols.map(([key, label, , wide]) => (
                                <th key={key} className={cn(wide && "max-[700px]:hidden")}>
                                  <button
                                    type="button"
                                    disabled={key === "stop"}
                                    onClick={() => {
                                      if (sort === key) setDesc((value) => !value)
                                      else {
                                        setSort(key)
                                        setDesc(true)
                                      }
                                    }}
                                    className="flex min-h-[42px] w-full items-center gap-1 whitespace-nowrap px-3 py-2 text-left text-xs font-semibold text-muted-foreground transition-colors hover:bg-primary/5 hover:text-foreground disabled:cursor-default disabled:opacity-60"
                                  >
                                    {label}
                                    {tableModel.nextSort === key ? (desc ? " ↓" : " ↑") : ""}
                                  </button>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tableModel.visible.map((row, index) => (
                              <tr key={index}>
                                {tableModel.cols.map(([key, label, format, wide]) => {
                                  const raw = row[key]
                                  const rank =
                                    key === tableModel.nextSort &&
                                    typeof raw === "number" &&
                                    raw > 0 &&
                                    key !== "pid" &&
                                    key !== "port"
                                  const value = format ? format(raw) : String(raw ?? "—")
                                  return (
                                    <td
                                      key={key}
                                      data-label={label}
                                      className={cn(
                                        "whitespace-nowrap",
                                        wide && "max-[700px]:hidden",
                                        key === PRIMARY_COLUMN[tab] && "text-foreground",
                                      )}
                                      style={
                                        rank
                                          ? {
                                              backgroundImage: `linear-gradient(to right, color-mix(in srgb, var(--an-accent) 14%, transparent) ${
                                                (Number(raw) * 100) / tableModel.max
                                              }%, transparent ${(Number(raw) * 100) / tableModel.max}%)`,
                                            }
                                          : undefined
                                      }
                                    >
                                      {key === "stop" ? (
                                        row.allowed ? (
                                          <Button
                                            variant="danger"
                                            size="sm"
                                            onClick={() =>
                                              setTarget({
                                                machine: selected,
                                                pid: Number(row.pid),
                                                started: Number(row.create_time),
                                                row: row as Row,
                                              })
                                            }
                                          >
                                            Stop
                                          </Button>
                                        ) : (
                                          <span className="text-muted-foreground">—</span>
                                        )
                                      ) : key === "name" && KINDS[tab] ? (
                                        <button
                                          type="button"
                                          onClick={() => drill(row)}
                                          className="break-words text-left text-primary underline decoration-primary/35 underline-offset-2 hover:decoration-primary"
                                        >
                                          {value}
                                        </button>
                                      ) : (
                                        value
                                      )}
                                    </td>
                                  )
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </section>
                </>
              ) : null}
            </>
          )}
        </>
      )}

      <StopDialog
        target={target}
        onClose={() => {
          setTarget(null)
          void reportQuery.refetch()
          if (selected) void historyQuery.refetch()
        }}
        onStopped={() => {
          void queryClient.invalidateQueries({ queryKey: ["analytics-report"] })
          void queryClient.invalidateQueries({ queryKey: ["analytics-history"] })
        }}
      />
    </>
  )
}
