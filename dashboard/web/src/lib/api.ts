export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
  })
  if (response.status === 401) {
    const next = encodeURIComponent(location.pathname + location.search)
    location.replace(`/login?next=${next}`)
    throw new ApiError("Session expired.", 401)
  }
  let body: unknown = null
  const text = await response.text()
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }
  if (!response.ok) {
    const detail =
      body && typeof body === "object" && body !== null
        ? ("detail" in body && typeof body.detail === "string" && body.detail) ||
          ("error" in body && typeof body.error === "string" && body.error) ||
          "Request failed."
        : typeof body === "string" && body
          ? body
          : "Request failed."
    throw new ApiError(detail, response.status)
  }
  return body as T
}

export interface Service {
  name: string
  slug: string
  aliases: string[]
  app: string
  desc: string
  port: number
  public?: string | null
  category: string
  icon: string
  num: number
  hosts: string[]
  hosts_display: string
  local_url: string
  local_display: string
  has_public: boolean
  has_local: boolean
  public_url: string | null
  public_display: string | null
  short_path: string
  target_url: string
  target_kind: "public" | "local"
}

export interface PinnedFolder {
  name: string
  path: string
  local_url: string
  local_display: string
  public_url: string
  public_display: string
  dir_display: string
}

export interface ServiceSection {
  id: string
  label: string
  wide?: boolean
  cols?: number
  services: Service[]
}

export interface DashboardData {
  sections: ServiceSection[]
  pinned_folders: PinnedFolder[]
  total: number
}

export interface HealthData {
  results: Record<string, boolean>
  checked_at: string
  cached_for: number
}

export interface TailscaleDevice {
  id: string
  hostname: string
  display_name: string
  user: string
  tailscale_ip: string
  os: string
  client_version: string
  online: boolean
  last_seen: string
  last_seen_raw: string | null
  authorized: boolean
}

export interface BatteryInfo {
  percent: number
  status: string
  charging: boolean
}

export interface TailscaleData {
  devices: TailscaleDevice[]
  batteries: Record<string, BatteryInfo>
  checked_at: string | null
  online_count: number
  total: number
  cached_for: number
  tailnet: string
  error?: string
}

export interface Shortcut {
  slug: string
  aliases: string[]
  path: string
  name: string
  app: string
  target: string
  kind: "public" | "local"
}

export interface ShortcutData {
  shortcuts: Shortcut[]
}

export interface FleetMachine {
  name: string
  address: string
  monitored: boolean
  online: boolean
  os?: string
  last?: string
  cpu?: number | null
  ram?: number | null
  battery?: BatterySnapshot | null
  system?: string | null
  cores?: number | null
  at?: number
  battery_percent?: number | null
}

export interface BatterySnapshot {
  percent?: number | null
  secsleft?: number | null
  power_plugged?: boolean
  charging?: boolean
  temperature?: number | null
  voltage?: number | null
  cycles?: number | null
}

export interface ProcessRow {
  pid: number
  ppid?: number
  name?: string
  username?: string
  status?: string
  create_time?: number
  cpu?: number | null
  rss?: number | null
  vms?: number | null
  num_threads?: number
  nice?: number
  age?: number | null
  seconds?: number
  allowed?: boolean
  port?: number
  protocol?: string
  address?: string
}

export interface HostSnapshot {
  host: string
  system?: string
  at: number
  boot: number
  load: number[]
  times?: unknown[]
  cores?: (number | null)[]
  memory?: Record<string, number>
  swap?: { total?: number; used?: number }
  io?: { read_bytes?: number; write_bytes?: number }
  uplinks?: string[]
  networks?: Record<string, unknown>[]
  disks?: Record<string, unknown>[]
  processes: ProcessRow[]
  ports?: ProcessRow[]
  battery?: BatterySnapshot | null
  temperatures?: Record<string, unknown>[]
  accounting?: {
    at?: number
    containers?: Record<string, unknown>[]
    logs?: Record<string, Record<string, unknown>>
    issues?: string[]
    docker?: boolean
    proxy?: boolean
  }
  storage_error?: string
  partial?: boolean
  [key: string]: unknown
}

export interface AnalyticsReport {
  fleet: FleetMachine[]
  warning?: string | null
  selected: string
  data: HostSnapshot | null
  history: Record<string, number | null>[]
  control: boolean
}

export interface HistorySeriesPoint {
  at: number
  [key: string]: number | null
}

export interface HistoryBreakdownRow {
  kind: "host" | "interface" | "project" | "container" | "proxy"
  name: string
  parent?: string
  rx?: number | null
  tx?: number | null
  read?: number | null
  write?: number | null
  requests?: number | null
  success?: number | null
  redirects?: number | null
  errors?: number | null
  failures?: number | null
  unknown?: number | null
  duration?: number | null
  peak?: number | null
  [key: string]: unknown
}

export interface AnalyticsHistory {
  start: number
  end: number
  step: number
  breakdown: HistoryBreakdownRow[]
  series: HistorySeriesPoint[]
}

export interface StopPayload {
  machine: string
  pid: number
  started: number
  signal: "TERM" | "KILL"
  password: string
}
