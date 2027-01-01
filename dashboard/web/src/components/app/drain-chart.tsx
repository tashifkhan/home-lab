import { defineChart, barY } from "@tanstack/charts"
import { Chart } from "@tanstack/charts/react"
import { scaleBand } from "@tanstack/charts/scales/band"
import { scaleLinear } from "@tanstack/charts/scales/linear"
import type { HistorySeriesPoint } from "@/lib/api"

export function DrainChart({ points, onFocus }: {
  points: HistorySeriesPoint[]
  onFocus: (index: number | null) => void
}) {
  const data = points.map(({ at, watts }, index) => ({ at: String(at), watts, index }))
  const definition = defineChart({
    marks: [barY(data, { x: "at", y: "watts", fill: "var(--md-primary)" })],
    scales: {
      x: { scale: () => scaleBand<string>().padding(0.15), axis: false },
      y: { scale: scaleLinear().domain([0, Math.max(1, ...data.map(d => d.watts ?? 0))]), grid: true },
    },
  })
  return <Chart definition={definition} height={164} ariaLabel="Battery drain in watts"
    onFocusChange={point => onFocus(point?.datum.index ?? null)} />
}
