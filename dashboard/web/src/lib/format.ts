export const fmt = (n: number | null | undefined) =>
  n == null ? "—" : Number(n).toLocaleString(undefined, { maximumFractionDigits: 1 })

export function bytes(n: number | null | undefined) {
  if (n == null) return "—"
  const i = Math.min(5, Math.floor(Math.log2(Math.max(n, 1)) / 10))
  return `${fmt(n / 1024 ** i)} ${["B", "KiB", "MiB", "GiB", "TiB", "PiB"][i]}`
}

export const pct = (n: number | null | undefined) => (n == null ? "—" : `${fmt(n)}%`)
export const rate = (n: number | null | undefined) => (n == null ? "—" : `${bytes(n)}/s`)

export function age(seconds: number | null | undefined) {
  if (seconds == null) return "—"
  const s = Math.max(0, Math.round(seconds))
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
  if (s >= 60) return `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s`
  return `${s}s`
}

export function clock(seconds: number | null | undefined) {
  if (seconds == null) return "—"
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.round((s % 3600) / 60)
  return h ? `${h}h ${m}m` : `${m}m`
}

export function bucket(seconds: number) {
  return seconds >= 3600
    ? `${Math.round(seconds / 3600)}h`
    : seconds >= 60
      ? `${Math.round(seconds / 60)}m`
      : `${seconds}s`
}

export function temp(v: unknown) {
  if (v == null || Number.isNaN(Number(v))) return "—"
  return `${Number(v).toFixed(1)} °C`
}

const SENSOR_NAMES: Record<string, string> = {
  battery: "Battery",
  "battery-gauge": "Battery gauge",
  acpitz: "ACPI thermal",
  coretemp: "CPU package",
  k10temp: "CPU",
  nvme: "NVMe drive",
  iwlwifi_1: "Wi-Fi",
  cpu_thermal: "CPU thermal",
}

export function sensorName(v: unknown) {
  const key = String(v ?? "—")
  return (
    SENSOR_NAMES[key] ||
    key
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

export function sensorLocation(v: unknown) {
  return String(v ?? "—")
    .replace(/^AppleSmartBattery gauge$/, "Smart battery gauge")
    .replace(/^AppleSmartBattery$/, "Smart battery")
}

export function titleCase(s: string) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

export function batteryState(b: { charging?: boolean; power_plugged?: boolean }) {
  if (b.charging) return "Charging"
  if (b.power_plugged) return "Plugged in"
  return "On battery"
}

export function batteryNote(b: {
  charging?: boolean
  power_plugged?: boolean
  secsleft?: number | null
  temperature?: number | null
  voltage?: number | null
  cycles?: number | null
}) {
  const parts = [batteryState(b)]
  if (!b.power_plugged && b.secsleft != null && b.secsleft > 0) parts.push(`${clock(b.secsleft)} left`)
  if (b.temperature != null) parts.push(`${fmt(b.temperature)} °C`)
  if (b.voltage != null) parts.push(`${fmt(b.voltage)} V`)
  if (b.cycles != null) parts.push(`${fmt(b.cycles)} cycles`)
  return parts.join(" · ")
}

export function batteryColor(value: number) {
  if (value <= 20) return "var(--md-error)"
  if (value <= 40) return "var(--md-primary)"
  return "var(--md-ok)"
}
