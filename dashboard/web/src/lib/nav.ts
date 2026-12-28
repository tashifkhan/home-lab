import {
  BarChart3Icon,
  LayoutDashboardIcon,
  Link2Icon,
  NetworkIcon,
} from "lucide-react"

export type NavMotion = "hop" | "turn" | "wiggle" | "none"

export const NAV = [
  { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboardIcon, motion: "hop" as NavMotion },
  { href: "/tailscale", label: "Network", short: "Network", icon: NetworkIcon, motion: "turn" as NavMotion },
  { href: "/go", label: "Links", short: "Links", icon: Link2Icon, motion: "wiggle" as NavMotion },
  { href: "/analytics", label: "Analytics", short: "Analytics", icon: BarChart3Icon, motion: "hop" as NavMotion },
] as const

export function isActiveNav(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export const NAV_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/tailscale": "Network",
  "/go": "Links",
  "/analytics": "Analytics",
  "/components": "Components",
}
