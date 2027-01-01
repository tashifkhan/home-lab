import { pulse } from "@/lib/haptics"
import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import {
  EyeIcon,
  EyeOffIcon,
  LockKeyholeIcon,
  PaletteIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { TextField } from "@/components/ui/text-field"
import { MiniLoader } from "@/components/ui/loading-indicator"
import { AppearanceDialog } from "@/components/app/appearance-dialog"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => ({
    next:
      typeof search.next === "string" && search.next.startsWith("/") && !search.next.startsWith("//")
        ? search.next
        : undefined,
  }),
  head: () => ({ meta: [{ title: "Sign in · arr.tashif.codes" }] }),
  component: LoginPage,
})

function LoginPage() {
  const search = Route.useSearch()
  const next = search.next ?? "/"
  const options = useQuery({
    queryKey: ["login-options"],
    queryFn: async () => (await fetch("/api/login/options")).json() as Promise<{ google: boolean }>,
    retry: false,
  })
  const [password, setPassword] = useState("")
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("sso") === "failed"
      ? "Google sign-in failed. Check the account or use your dashboard password." : "",
  )
  const [appearanceOpen, setAppearanceOpen] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, next }),
      })
      const body = (await response.json().catch(() => ({}))) as { error?: string; next?: string }
      if (!response.ok) {
        pulse("error")
        setError(
          body.error ??
            (response.status === 429
              ? "Too many attempts. Try again in a minute."
              : "Incorrect password."),
        )
        setBusy(false)
        return
      }
      window.location.assign(body.next ?? next)
    } catch {
      pulse("error")
      setError("Could not reach the dashboard. Check your connection and try again.")
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex h-14 items-center gap-3 px-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/static/icons/icon-192x192.png?v=3"
            alt=""
            width={32}
            height={32}
            className="size-8 rounded-full object-cover"
          />
          <span className="text-[1.05rem] font-semibold tracking-[-0.01em]">arr.tashif.codes</span>
        </div>
        <Button
          variant="text"
          size="icon"
          aria-label="Appearance"
          className="ml-auto"
          onClick={() => setAppearanceOpen(true)}
        >
          <PaletteIcon className="size-[22px]" />
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-[calc(2rem+var(--safe-bottom))] pt-4">
        <Card className="m3-enter w-full max-w-[420px] gap-0 rounded-[calc(var(--shape-xl-inc))] border-0 bg-[var(--md-surface-container-low)] p-6 shadow-none sm:p-8">
          <div className="mb-6 grid size-16 place-items-center rounded-[50%_50%_50%_16px] bg-primary-container text-on-primary-container">
            <LockKeyholeIcon className="size-7" />
          </div>
          <h1 className="m3-headline text-[1.9rem] font-bold leading-tight">
            Sign in to <span className="text-primary">arr.tashif</span>.codes
          </h1>
          <p className="mb-7 mt-2 text-sm leading-relaxed text-muted-foreground">
            Sign in to view your machines and services.
          </p>

          {error ? (
            <div
              role="alert"
              className="mb-5 flex items-center gap-3 rounded-[var(--shape-lg)] bg-[var(--md-error-container)] px-4 py-3.5 text-sm leading-snug text-[var(--md-on-error-container)]"
            >
              <TriangleAlertIcon className="size-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {options.data?.google && (
            <Button variant="outlined" className="mb-5 w-full"
              onClick={() => window.location.assign(`/auth/google?next=${encodeURIComponent(next)}`)}>
              Continue with Google
            </Button>
          )}
          <form onSubmit={submit} className="flex flex-col gap-6">
            <TextField
              id="password"
              name="password"
              label="Password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              autoFocus
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
              trailing={
                <Button
                  type="button"
                  variant="text"
                  size="icon"
                  aria-label={show ? "Hide password" : "Show password"}
                  aria-pressed={show}
                  onClick={() => setShow((value) => !value)}
                  className="size-10"
                >
                  {show ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
                </Button>
              }
            />
            <Button type="submit" size="lg" disabled={busy} className={cn("w-full", busy && "opacity-90")}>
              {busy ? <MiniLoader /> : null}
              <span>{busy ? "Signing in…" : "Sign in"}</span>
            </Button>
          </form>
        </Card>
      </main>

      <AppearanceDialog open={appearanceOpen} onOpenChange={setAppearanceOpen} />
    </div>
  )
}
