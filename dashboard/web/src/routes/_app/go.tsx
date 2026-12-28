import { useMemo, useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import {
  GlobeIcon,
  NetworkIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PageLoading } from "@/components/ui/loading-indicator"
import { SearchBar } from "@/components/ui/search-bar"
import { api, type ShortcutData } from "@/lib/api"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/_app/go")({
  head: () => ({ meta: [{ title: "Links · arr.tashif.codes" }] }),
  component: LinksPage,
})

function LinksPage() {
  const shortcuts = useQuery({
    queryKey: ["shortcuts"],
    queryFn: () => api<ShortcutData>("/shortcuts"),
    staleTime: 60_000,
  })
  const [term, setTerm] = useState("")
  const clean = term.trim().toLowerCase()

  const rows = useMemo(() => {
    const all = shortcuts.data?.shortcuts ?? []
    if (!clean) return all
    return all.filter((item) =>
      [item.slug, item.path, item.name, item.app, item.target, ...item.aliases]
        .join(" ")
        .toLowerCase()
        .includes(clean),
    )
  }, [shortcuts.data, clean])

  return (
    <>
      <section className="px-1 pb-4 pt-1 md:pt-4">
        <h1 className="m3-display text-[clamp(1.75rem,6vw,2.25rem)] font-extrabold tracking-[-0.035em]">
          Links
        </h1>
        <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
          Short paths on this host jump straight to a service. They use the public hostname when there is one and the
          Tailscale address otherwise.{" "}
          <code className="rounded-md bg-primary-container px-2 py-0.5 font-mono text-xs text-on-primary-container">
            arr.tashif.codes/t3
          </code>{" "}
          and{" "}
          <code className="rounded-md bg-[var(--md-surface-container-high)] px-2 py-0.5 font-mono text-xs text-foreground">
            /go/t3
          </code>{" "}
          both work.
        </p>
        <SearchBar
          id="shortcuts-search"
          shortcut
          value={term}
          onValueChange={setTerm}
          placeholder="Filter shortcuts"
          aria-label="Filter shortcuts"
          className="mt-4 max-w-[420px]"
          trailing={
            <kbd className="hidden h-6 items-center rounded-md border border-[var(--md-outline-variant)] px-2 font-mono text-[0.7rem] text-muted-foreground sm:inline-flex">
              /
            </kbd>
          }
        />
      </section>

      {shortcuts.isPending ? (
        <PageLoading label="Loading links" />
      ) : shortcuts.isError ? (
        <Card className="items-center gap-3 rounded-[var(--shape-xl)] border-0 bg-[var(--md-error-container)] p-8 text-center text-[var(--md-on-error-container)] shadow-none">
          <TriangleAlertIcon className="size-7" />
          <div className="text-lg font-semibold">Could not load shortcuts</div>
          <p className="text-sm opacity-90">{(shortcuts.error as Error).message}</p>
          <Button variant="tonal" onClick={() => shortcuts.refetch()}>
            <RefreshCwIcon />
            Retry
          </Button>
        </Card>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-2.5 px-1 pt-2">
            <h2 className="m3-headline text-2xl font-bold">Shortcuts</h2>
            <Badge variant="secondary" className="h-6 min-w-6 rounded-full px-2 text-xs font-bold">
              {rows.length}
            </Badge>
          </div>
          <div className="flex flex-col gap-[3px]">
            {rows.map((item, index) => {
              const shapes = [
                "rounded-[30%]",
                "rounded-[50%_50%_50%_16px]",
                "rounded-[50%_50%_14px_14px]",
                "rounded-[16px_50%]",
              ]
              return (
                <a
                  key={item.slug}
                  href={item.path}
                  title={item.target}
                  className={cn(
                    "m3-state m3-enter grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-[var(--shape-xs)] bg-[var(--md-surface-container-low)] px-4 py-3.5 transition-all duration-200 hover:bg-[var(--md-surface-container)] sm:grid-cols-[auto_9.5rem_minmax(0,1fr)_auto] sm:gap-x-4",
                    index === 0 && "rounded-t-[var(--shape-lg-inc)]",
                    index === rows.length - 1 && "rounded-b-[var(--shape-lg-inc)]",
                  )}
                  style={{ animationDelay: `${Math.min(index, 12) * 18}ms` }}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "row-span-2 grid size-10 shrink-0 place-items-center bg-secondary text-secondary-foreground sm:row-span-1",
                      shapes[index % 4],
                    )}
                  >
                    {item.kind === "public" ? (
                      <GlobeIcon className="size-[18px]" />
                    ) : (
                      <NetworkIcon className="size-[18px]" />
                    )}
                  </span>
                  <span className="col-start-2 row-start-1 truncate font-mono text-[13px] font-semibold text-primary">
                    {item.path}
                  </span>
                  <span className="col-start-2 row-start-2 min-w-0 sm:col-start-3 sm:row-start-1">
                    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="shrink-0 text-base font-semibold">{item.name}</span>
                      <span className="truncate text-sm text-muted-foreground">{item.app}</span>
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                      {item.target.replace(/^https?:\/\//, "")}
                    </span>
                    {item.aliases.length > 0 ? (
                      <span className="mt-0.5 block truncate font-mono text-[10px] text-muted-foreground">
                        {item.aliases.map((alias) => `/${alias}`).join(" ")}
                      </span>
                    ) : null}
                  </span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "col-start-3 row-start-1 h-7 justify-self-end rounded-full px-2.5 font-sans text-[11px] font-semibold uppercase tracking-wider sm:col-start-4",
                      item.kind === "public"
                        ? "bg-primary-container text-on-primary-container"
                        : "bg-secondary text-secondary-foreground",
                    )}
                  >
                    {item.kind}
                  </Badge>
                </a>
              )
            })}
          </div>
          {rows.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No shortcuts match.</p>
          ) : null}
        </>
      )}
    </>
  )
}
