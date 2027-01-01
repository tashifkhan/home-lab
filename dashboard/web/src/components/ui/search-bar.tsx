import type { InputHTMLAttributes, ReactNode } from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export function SearchBar({
  value,
  onValueChange,
  onClear,
  trailing,
  className,
  shortcut = false,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  value: string
  onValueChange: (value: string) => void
  onClear?: () => void
  trailing?: ReactNode
  shortcut?: boolean
}) {
  return (
    <label
      data-slot="search-bar"
      className={cn(
        "group flex h-12 w-full items-center gap-3 rounded-[var(--shape-full)] bg-[var(--md-surface-container-high)] px-4 text-foreground transition-shadow duration-200 focus-within:ring-2 focus-within:ring-primary/60",
        className,
      )}
    >
      <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
      <input
        type="search"
        data-search-shortcut={shortcut ? "" : undefined}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onValueChange("")
            onClear?.()
          }}
          className="m3-state grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
        >
          <XIcon className="size-4" />
        </button>
      ) : null}
      {trailing}
    </label>
  )
}
