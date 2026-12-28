import { useMemo, useState } from "react"
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

export function M3DatePicker({
  value,
  onChange,
  label = "Date",
}: {
  value?: Date
  onChange?: (date: Date) => void
  label?: string
}) {
  const [selected, setSelected] = useState<Date>(value ?? new Date())
  const [view, setView] = useState({ year: selected.getFullYear(), month: selected.getMonth() })
  const [open, setOpen] = useState(false)

  const days = useMemo(() => {
    const first = new Date(view.year, view.month, 1)
    const start = first.getDay()
    const count = new Date(view.year, view.month + 1, 0).getDate()
    const cells: (number | null)[] = Array.from({ length: start }, () => null)
    for (let day = 1; day <= count; day++) cells.push(day)
    return cells
  }, [view])

  function pick(day: number) {
    const next = new Date(view.year, view.month, day)
    setSelected(next)
    onChange?.(next)
    setOpen(false)
  }

  function shift(delta: number) {
    setView((current) => {
      const date = new Date(current.year, current.month + delta, 1)
      return { year: date.getFullYear(), month: date.getMonth() }
    })
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outlined" aria-label={`${label}: ${selected.toLocaleDateString()}`} />
        }
      >
        <CalendarIcon />
        <span>{selected.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] rounded-[var(--shape-lg)] border-0 bg-[var(--md-surface-container-high)] p-3">
        <div className="flex items-center justify-between">
          <Button variant="text" size="icon-sm" aria-label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeftIcon />
          </Button>
          <div className="text-sm font-semibold">
            {MONTHS[view.month]} {view.year}
          </div>
          <Button variant="text" size="icon-sm" aria-label="Next month" onClick={() => shift(1)}>
            <ChevronRightIcon />
          </Button>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[0.68rem] font-semibold text-muted-foreground">
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
            <span key={`${day}-${index}`}>{day}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {days.map((day, index) =>
            day ? (
              <button
                key={`${view.year}-${view.month}-${day}`}
                type="button"
                onClick={() => pick(day)}
                className={cn(
                  "m3-state grid size-9 place-items-center rounded-full text-sm transition-colors",
                  selected.getFullYear() === view.year &&
                    selected.getMonth() === view.month &&
                    selected.getDate() === day
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-secondary hover:text-secondary-foreground",
                )}
              >
                {day}
              </button>
            ) : (
              <span key={`empty-${index}`} />
            ),
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function M3TimePicker({
  value = "12:00",
  onChange,
}: {
  value?: string
  onChange?: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [time, setTime] = useState(value)
  const [hour, minute] = time.split(":").map(Number)

  function choose(nextHour: number, nextMinute: number) {
    const formatted = `${String(nextHour).padStart(2, "0")}:${String(nextMinute).padStart(2, "0")}`
    setTime(formatted)
    onChange?.(formatted)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outlined" aria-label={`Time: ${time}`} />}>
        <ClockIcon />
        <span>{time}</span>
      </PopoverTrigger>
      <PopoverContent className="w-[240px] rounded-[var(--shape-lg)] border-0 bg-[var(--md-surface-container-high)] p-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="no-scrollbar flex max-h-44 flex-col gap-0.5 overflow-y-auto">
            {Array.from({ length: 24 }, (_, index) => index).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => choose(h, minute)}
                className={cn(
                  "h-9 rounded-full text-sm font-semibold transition-colors",
                  h === hour
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-secondary hover:text-secondary-foreground",
                )}
              >
                {String(h).padStart(2, "0")}
              </button>
            ))}
          </div>
          <div className="no-scrollbar flex max-h-44 flex-col gap-0.5 overflow-y-auto">
            {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  choose(hour, m)
                  setOpen(false)
                }}
                className={cn(
                  "h-9 rounded-full text-sm font-semibold transition-colors",
                  m === minute
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-secondary hover:text-secondary-foreground",
                )}
              >
                {String(m).padStart(2, "0")}
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
