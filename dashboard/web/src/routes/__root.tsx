import { useEffect, type ReactNode } from "react"
import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router"
import { QueryClientProvider } from "@tanstack/react-query"
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { NotFoundPage } from "@/components/app/not-found"
import { BOOT, syncThemeColor } from "@/lib/theme"
import { queryClient } from "@/lib/query"
import appCss from "../styles.css?url"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#000000" },
      { name: "color-scheme", content: "dark light" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Home Lab" },
      { name: "format-detection", content: "telephone=no" },
      { title: "arr.tashif.codes · home lab" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/static/favicon.png?v=3" },
      { rel: "manifest", href: "/manifest.webmanifest?v=4" },
      { rel: "apple-touch-icon", href: "/static/icons/apple-touch-icon.png?v=3" },
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
})

function RootComponent() {
  useEffect(() => {
    syncThemeColor()
    const media = matchMedia("(prefers-color-scheme: dark)")
    media.addEventListener("change", syncThemeColor)
    window.addEventListener("appearance-change", syncThemeColor)
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {})
    }
    return () => {
      media.removeEventListener("change", syncThemeColor)
      window.removeEventListener("appearance-change", syncThemeColor)
    }
  }, [])
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delay={350}>
        <Outlet />
        <Toaster position="bottom-center" />
        {import.meta.env.DEV ? (
          <>
            <TanStackRouterDevtools position="bottom-right" />
            <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-right" />
          </>
        ) : null}
      </TooltipProvider>
    </QueryClientProvider>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-md-theme="amber"
      data-md-shape="soft"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
