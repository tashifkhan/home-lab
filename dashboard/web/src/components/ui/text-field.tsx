import * as React from "react"
import { cn } from "@/lib/utils"

export function TextField({
  id,
  label,
  variant = "outlined",
  trailing,
  className,
  inputClassName,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  variant?: "outlined" | "filled"
  trailing?: React.ReactNode
  inputClassName?: string
}) {
  const outlined = variant === "outlined"
  return (
    <div className={cn("relative", className)}>
      <input
        id={id}
        placeholder=" "
        className={cn(
          "peer h-14 w-full rounded-[var(--shape-xs)] px-4 pb-1 pt-4 text-base text-foreground outline-none transition-colors duration-200 placeholder:text-transparent autofill:bg-transparent",
          outlined
            ? "border border-[var(--md-outline)] bg-transparent focus:border-primary focus:ring-1 focus:ring-primary"
            : "border-b border-[var(--md-outline)] bg-[var(--md-surface-container-highest)] focus:border-primary focus:border-b-2",
          trailing && "pr-12",
          inputClassName,
        )}
        {...props}
      />
      <label
        htmlFor={id}
        className={cn(
          "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 bg-background px-1 text-base text-muted-foreground transition-all duration-200",
          outlined ? "bg-background" : "bg-[var(--md-surface-container-highest)]",
          "peer-focus:top-0 peer-focus:text-xs peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs",
        )}
      >
        {label}
      </label>
      {trailing ? <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div> : null}
    </div>
  )
}
