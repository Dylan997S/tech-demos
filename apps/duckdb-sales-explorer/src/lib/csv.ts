import type { QueryResult } from "@/lib/types"

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`
  }
  return value
}

export function resultToCsv(result: QueryResult): string {
  const header = result.columns.map((column) => escapeCsv(column.name)).join(",")
  const lines = result.rows.map((row) =>
    result.columns
      .map((column) => {
        const value = row[column.name]
        if (value == null) return ""
        return escapeCsv(String(value))
      })
      .join(","),
  )
  return [header, ...lines].join("\n") + "\n"
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
