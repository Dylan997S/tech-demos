export type CellValue = string | number | boolean | null

export type QueryColumn = {
  name: string
  type: string
}

export type QueryRow = Record<string, CellValue>

export type QueryResult = {
  columns: QueryColumn[]
  rows: QueryRow[]
  elapsedMs: number
  sql: string
}

export type SchemaColumn = {
  name: string
  type: string
}

export type SchemaTable = {
  name: string
  rowCount: number
  columns: SchemaColumn[]
}

export type ChartKind = "bar" | "line"

export type ChartSuggestion = {
  kind: ChartKind
  xKey: string
  yKey: string
  title: string
}
