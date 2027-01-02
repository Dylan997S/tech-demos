import { toNumber } from "@/lib/format"
import type { ChartSuggestion, QueryResult } from "@/lib/types"

function isNumericColumn(result: QueryResult, name: string): boolean {
  const values = result.rows.map((row) => row[name]).filter((value) => value != null)
  if (values.length === 0) return false
  return values.every((value) => toNumber(value) != null)
}

function looksTemporal(result: QueryResult, name: string): boolean {
  const sample = result.rows
    .map((row) => row[name])
    .filter((value) => value != null)
    .slice(0, 12)
    .map(String)

  if (sample.length === 0) return false
  return sample.every(
    (value) =>
      /^\d{4}-\d{2}(-\d{2})?/.test(value) ||
      /^\d{4}\/\d{2}/.test(value) ||
      /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(value),
  )
}

export function suggestChart(result: QueryResult | null): ChartSuggestion | null {
  if (!result || result.columns.length < 2 || result.rows.length === 0) return null

  const numeric = result.columns.filter((column) => isNumericColumn(result, column.name))
  const categorical = result.columns.filter((column) => !isNumericColumn(result, column.name))
  if (numeric.length === 0) return null

  const xColumn = categorical[0] ?? result.columns[0]
  const yColumn = numeric.find((column) => column.name !== xColumn.name) ?? numeric[0]
  if (!xColumn || !yColumn || xColumn.name === yColumn.name) return null

  const kind = looksTemporal(result, xColumn.name) || result.rows.length > 24 ? "line" : "bar"
  return {
    kind,
    xKey: xColumn.name,
    yKey: yColumn.name,
    title: `${yColumn.name} by ${xColumn.name}`,
  }
}

export function chartRows(result: QueryResult, suggestion: ChartSuggestion) {
  return result.rows.slice(0, 40).map((row) => ({
    [suggestion.xKey]: row[suggestion.xKey] == null ? "NULL" : String(row[suggestion.xKey]),
    [suggestion.yKey]: toNumber(row[suggestion.yKey]) ?? 0,
  }))
}
