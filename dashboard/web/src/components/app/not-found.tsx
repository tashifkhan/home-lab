import { Link, useRouterState } from "@tanstack/react-router"
import { AlertCircleIcon, CompassIcon, Link2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { AppShell } from "@/components/app/app-shell"

export function NotFoundPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  return (
    <AppShell>
      <div className="grid min-h-[calc(100dvh-190px)] place-items-center py-6">
        <Card className="m3-enter w-full max-w-[460px] items-center rounded-[var(--shape-xl-inc)] border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-5 py-8 text-center shadow-none">
          <div className="mx-auto mb-4 grid size-[76px] place-items-center rounded-[50%_50%_50%_24px] border-[1.5px] border-primary/60 bg-[var(--md-surface-container)] text-primary">
            <AlertCircleIcon className="size-9" />
          </div>
          <Badge variant="secondary" className="mb-3 h-7 rounded-full px-3 font-mono text-xs tracking-[0.08em]">
            404
          </Badge>
          <h1 className="m3-headline text-2xl font-bold">Page not found</h1>
          <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
            We couldn't find{" "}
            <code className="rounded-md bg-[var(--md-surface-container-high)] px-1.5 py-0.5 font-mono text-xs text-foreground">
              {pathname}
            </code>{" "}
            on this dashboard. It may have moved or the shortcut doesn't exist.
          </p>
          <div className="mt-5 flex w-full flex-col gap-2">
            <Button variant="filled" size="lg" render={<Link to="/" />} className="w-full">
              <CompassIcon />
              Open dashboard
            </Button>
            <Button variant="tonal" size="lg" render={<Link to="/go" />} className="w-full">
              <Link2Icon />
              Browse shortcuts
            </Button>
          </div>
        </Card>
      </div>
    </AppShell>
  )
}
