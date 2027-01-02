export type HistoryClip = {
  id: string
  createdAt: number
  text: string
  voice: string
  speed: number
  durationSec: number
  generationMs: number
  rtf: number
  wav: Blob
}

const DB_NAME = "kokoro-tts-studio"
const STORE = "clips"
const VERSION = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"))
  })
}

export async function listClips(): Promise<HistoryClip[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly")
    const request = tx.objectStore(STORE).getAll()
    request.onsuccess = () => {
      const clips = (request.result as HistoryClip[]).sort(
        (a, b) => b.createdAt - a.createdAt,
      )
      resolve(clips)
    }
    request.onerror = () => reject(request.error ?? new Error("Failed to read history"))
  })
}

export async function saveClip(clip: HistoryClip): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(clip)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("Failed to save clip"))
  })
}

export async function deleteClip(id: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("Failed to delete clip"))
  })
}
