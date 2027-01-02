import type { CellValue } from "@/lib/types"

export function normalizeCell(value: unknown): CellValue {
  if (value == null) return null
  if (typeof value === "bigint") {
    const asNumber = Number(value)
    return Number.isSafeInteger(asNumber) ? asNumber : value.toString()
  }
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "string") {
    return value
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10)
  }
  if (typeof value === "object") {
    if ("toJSON" in value && typeof value.toJSON === "function") {
      return normalizeCell(value.toJSON())
    }
    return String(value)
  }
  return String(value)
}

export function formatCell(value: CellValue): string {
  if (value == null) return "NULL"
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toLocaleString(undefined, { maximumFractionDigits: 4 })
  }
  return String(value)
}

export function toNumber(value: CellValue): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export function compareCells(a: CellValue, b: CellValue): number {
  if (a == null && b == null) return 0
  if (a == null) return -1
  if (b == null) return 1
  const aNum = toNumber(a)
  const bNum = toNumber(b)
  if (aNum != null && bNum != null) return aNum - bNum
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" })
}
