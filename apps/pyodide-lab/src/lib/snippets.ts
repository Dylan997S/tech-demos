import type { SavedSnippet } from "@/lib/types"

const STORAGE_KEY = "pyodide-lab.snippets"

export function loadSnippets(): SavedSnippet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as SavedSnippet[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.code === "string",
    )
  } catch {
    return []
  }
}

export function saveSnippets(snippets: SavedSnippet[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snippets))
}
