const DB_NAME = "tinyasr-live-studio"
const STORE = "models"

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"))
  })
}

export async function cacheGet(key: string): Promise<ArrayBuffer | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly")
    const req = tx.objectStore(STORE).get(key)
    req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null)
    req.onerror = () => reject(req.error ?? new Error("IndexedDB read failed"))
  })
}

export async function cacheSet(key: string, value: ArrayBuffer): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(value, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write failed"))
  })
}

export async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(buf)
  if (bytes.length < 2 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) return buf
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))
  return new Response(stream).arrayBuffer()
}

export type DownloadProgress = {
  loaded: number
  total: number
  cached: boolean
}

async function fetchWithProgress(
  url: string,
  onProgress: (p: DownloadProgress) => void,
): Promise<ArrayBuffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status} ${res.statusText}`)
  const total = Number(res.headers.get("content-length")) || 0
  if (!res.body) {
    const buf = await res.arrayBuffer()
    onProgress({ loaded: buf.byteLength, total: buf.byteLength, cached: false })
    return buf
  }
  const reader = res.body.getReader()
  const parts: Uint8Array[] = []
  let loaded = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    loaded += value.byteLength
    onProgress({ loaded, total: total || loaded, cached: false })
  }
  const out = new Uint8Array(loaded)
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.byteLength
  }
  return out.buffer
}

export async function loadCachedBytes(
  key: string,
  urls: string[],
  onProgress: (p: DownloadProgress) => void,
): Promise<{ bytes: ArrayBuffer; cached: boolean }> {
  const cached = await cacheGet(key)
  if (cached) {
    onProgress({ loaded: cached.byteLength, total: cached.byteLength, cached: true })
    return { bytes: cached, cached: true }
  }
  let lastError: unknown
  for (const url of urls) {
    try {
      const bytes = await fetchWithProgress(url, onProgress)
      await cacheSet(key, bytes)
      return { bytes, cached: false }
    } catch (err) {
      lastError = err
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Could not download ${key}`)
}
