import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { routeTree } from "./routeTree.gen"
import { queryClient } from "@/lib/query"
import { LoadingScreen } from "@/components/ui/loading-indicator"
import { TriangleAlertIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

function RoutePending() {
  return <LoadingScreen label="Loading" />
}

function RouteError({ reset }: { reset: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-background px-4 text-foreground">
      <div className="flex max-w-sm flex-col items-center gap-3 rounded-[var(--shape-xl)] bg-[var(--md-surface-container-low)] p-8 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-[var(--md-error-container)] text-[var(--md-on-error-container)]">
          <TriangleAlertIcon className="size-7" />
        </span>
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">The page could not be loaded.</p>
        <Button variant="tonal" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  )
}

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadDelay: 50,
    defaultPreloadStaleTime: 5_000,
    defaultPendingComponent: RoutePending,
    defaultPendingMs: 160,
    defaultPendingMinMs: 300,
    defaultErrorComponent: RouteError,
    defaultViewTransition: true,
    trailingSlash: "never",
  })
  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
