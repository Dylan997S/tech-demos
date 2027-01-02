import type { RecentScan } from "@/lib/ocr-types"

const KEY = "ocr-document-scanner.recent"
const LIMIT = 8

export function loadRecentScans(): RecentScan[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as RecentScan[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveRecentScan(scan: RecentScan): RecentScan[] {
  const next = [scan, ...loadRecentScans().filter((item) => item.id !== scan.id)].slice(0, LIMIT)
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function clearRecentScans(): void {
  localStorage.removeItem(KEY)
}
