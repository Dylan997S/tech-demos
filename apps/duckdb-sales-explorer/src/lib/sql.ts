export function quoteIdent(name: string): string {
  return `"${name.replaceAll('"', '""')}"`
}

export function tableNameFromFile(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "")
  let cleaned = base
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")

  if (!cleaned) cleaned = "uploaded_table"
  if (/^[0-9]/.test(cleaned)) cleaned = `t_${cleaned}`
  return cleaned
}

export function fileKind(fileName: string): "csv" | "parquet" | null {
  const lower = fileName.toLowerCase()
  if (lower.endsWith(".csv")) return "csv"
  if (lower.endsWith(".parquet") || lower.endsWith(".pq")) return "parquet"
  return null
}
