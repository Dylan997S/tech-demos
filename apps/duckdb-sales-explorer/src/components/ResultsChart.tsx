import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { chartRows, suggestChart } from "@/lib/chart"
import type { QueryResult } from "@/lib/types"

type ResultsChartProps = {
  result: QueryResult
}

export function ResultsChart({ result }: ResultsChartProps) {
  const suggestion = suggestChart(result)

  if (!suggestion) {
    return (
      <div
        data-testid="results-chart"
        className="flex h-72 items-center justify-center rounded-lg border text-sm text-muted-foreground"
      >
        No chart suggested for this result shape. Try a query with a label column and a numeric column.
      </div>
    )
  }

  const data = chartRows(result, suggestion)

  return (
    <div data-testid="results-chart" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{suggestion.title}</h3>
        <p className="text-xs text-muted-foreground">Suggested {suggestion.kind} chart</p>
      </div>
      <div className="h-72 rounded-lg border bg-card p-3">
        <ResponsiveContainer width="100%" height="100%">
          {suggestion.kind === "line" ? (
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey={suggestion.xKey} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey={suggestion.yKey}
                stroke="var(--chart-3)"
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            </LineChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey={suggestion.xKey} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey={suggestion.yKey}
                fill="var(--chart-3)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}
