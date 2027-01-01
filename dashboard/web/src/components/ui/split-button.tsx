import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDownIcon } from "lucide-react"

export function SplitButton({
  label,
  icon,
  onClick,
  menuLabel,
  actions,
  variant = "tonal",
  className,
}: {
  label: string
  icon?: ReactNode
  onClick: () => void
  menuLabel: string
  actions: { label: string; icon?: ReactNode; onClick: () => void }[]
  variant?: "filled" | "tonal" | "outlined" | "elevated"
  className?: string
}) {
  return (
    <div className={className}>
      <div className="inline-flex items-center overflow-hidden rounded-[var(--shape-full)]">
        <Button
          variant={variant}
          onClick={onClick}
          className="rounded-r-none pr-4 active:rounded-r-none"
        >
          {icon}
          {label}
        </Button>
        <span className="h-6 w-px bg-current opacity-20" aria-hidden="true" />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant={variant}
                size="icon"
                aria-label={menuLabel}
                className="rounded-l-none active:rounded-l-[var(--shape-md)]"
              />
            }
          >
            <ChevronDownIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            {actions.map((action) => (
              <DropdownMenuItem key={action.label} onClick={action.onClick}>
                {action.icon}
                {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
