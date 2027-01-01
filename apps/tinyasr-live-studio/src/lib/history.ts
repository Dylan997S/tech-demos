import type { SessionRecord } from "./tinyasr/types"

const KEY = "tinyasr-live-studio.sessions"
const LIMIT = 12

export function loadSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as SessionRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveSessions(sessions: SessionRecord[]) {
  localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, LIMIT)))
}

export function upsertSession(session: SessionRecord) {
  const next = [session, ...loadSessions().filter((s) => s.id !== session.id)].slice(0, LIMIT)
  try {
    saveSessions(next)
  } catch {
    const slim = next.map(({ audioDataUrl: _audio, ...rest }) => rest)
    saveSessions(slim)
  }
  return loadSessions()
}

export function deleteSession(id: string) {
  const next = loadSessions().filter((s) => s.id !== id)
  saveSessions(next)
  return next
}
