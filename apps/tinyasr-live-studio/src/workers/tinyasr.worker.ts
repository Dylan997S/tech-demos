/// <reference lib="webworker" />

type WasmExports = {
  memory: WebAssembly.Memory
  tinyasr_alloc: (n: number) => number
  tinyasr_dealloc: (p: number, n: number) => void
  tinyasr_load: (
    asr: number,
    asrLen: number,
    vad: number,
    vadLen: number,
    err: number,
    errLen: number,
  ) => number
  tinyasr_set_para: (m: number, para: number, paraLen: number, err: number, errLen: number) => number
  tinyasr_clock: () => number
  tinyasr_session_new: (
    m: number,
    lang: number,
    clock: number,
    beam: number,
    lowCpu: number,
    err: number,
    errLen: number,
  ) => number
  tinyasr_session_push: (s: number, pcm: number, n: number) => number
  tinyasr_session_finish: (s: number) => number
  tinyasr_session_free: (s: number) => void
  tinyasr_file_new: (m: number, lang: number, beam: number, err: number, errLen: number) => number
  tinyasr_file_push: (f: number, pcm: number, n: number) => void
  tinyasr_file_finish: (f: number) => void
  tinyasr_file_next: (f: number) => number
  tinyasr_file_position: (f: number) => number
  tinyasr_file_lang: (f: number) => number
  tinyasr_file_free: (f: number) => void
}

let x: WasmExports | null = null
let MEM: WebAssembly.Memory | null = null
let vad: Uint8Array | null = null
let para: Uint8Array | null = null
const models: Record<string, number> = {}
const BEAM = 1
let S = 0
let M = 0

const mem = () => new Uint8Array(MEM!.buffer)

function str(p: number): string | null {
  if (!p) return null
  const m = mem()
  let e = p
  while (m[e]) e++
  return new TextDecoder().decode(m.slice(p, e))
}

function put(b: Uint8Array): [number, number] {
  const p = x!.tinyasr_alloc(b.length)
  mem().set(b, p)
  return [p, b.length]
}

function cstr(s: string): [number, number] {
  return put(new TextEncoder().encode(s + "\0"))
}

function free(pair: [number, number]) {
  x!.tinyasr_dealloc(pair[0], pair[1])
}

function withPcm(a: Float32Array, f: (p: number) => number | void) {
  const p = x!.tinyasr_alloc(a.length * 4)
  new Float32Array(MEM!.buffer, p, a.length).set(a)
  try {
    return f(p)
  } finally {
    x!.tinyasr_dealloc(p, a.length * 4)
  }
}

function load(file: string, buf: ArrayBuffer) {
  if (models[file]) return
  const a = put(new Uint8Array(buf))
  const v = put(vad!)
  const err = x!.tinyasr_alloc(256)
  const m = x!.tinyasr_load(a[0], a[1], v[0], v[1], err, 256)
  free(a)
  free(v)
  const e = str(err)
  x!.tinyasr_dealloc(err, 256)
  if (!m) throw new Error(e || "could not load " + file)
  if (para) {
    const pb = put(para)
    const pe = x!.tinyasr_alloc(256)
    x!.tinyasr_set_para(m, pb[0], pb[1], pe, 256)
    free(pb)
    x!.tinyasr_dealloc(pe, 256)
  }
  models[file] = m
}

function create(make: (l: number, err: number, n: number) => number, lang: string) {
  const l = cstr(lang || "")
  const err = x!.tinyasr_alloc(512)
  mem()[err] = 0
  const p = make(l[0], err, 512)
  const e = str(err)
  free(l)
  x!.tinyasr_dealloc(err, 512)
  if (!p) throw new Error(e || "could not start recognition")
  return p
}

function stop() {
  if (!S || !x) return
  const json = str(x.tinyasr_session_finish(S))
  postMessage({ type: "events", ev: JSON.parse(json || "[]") })
  x.tinyasr_session_free(S)
  S = 0
}

self.onmessage = async (ev: MessageEvent) => {
  const m = ev.data
  try {
    if (m.type === "init") {
      vad = new Uint8Array(m.vad)
      para = m.para ? new Uint8Array(m.para) : null
      const instance = await WebAssembly.instantiate(m.wasm, {
        env: { now: () => performance.now() / 1000 },
      })
      x = instance.instance.exports as unknown as WasmExports
      MEM = x.memory
      postMessage({ type: "ready" })
    } else if (m.type === "model") {
      const t = performance.now()
      load(m.file, m.buf)
      postMessage({ type: "loaded", file: m.file, ms: performance.now() - t })
    } else if (m.type === "start") {
      stop()
      M = models[m.file]
      S = create((l, err, n) => x!.tinyasr_session_new(M, l, x!.tinyasr_clock(), BEAM, 0, err, n), m.lang)
      postMessage({ type: "started" })
    } else if (m.type === "audio") {
      if (S) {
        const json = withPcm(m.x, (p) => x!.tinyasr_session_push(S, p, m.x.length)) as number
        postMessage({ type: "events", ev: JSON.parse(str(json) || "[]") })
      }
    } else if (m.type === "stop") {
      stop()
      postMessage({ type: "stopped" })
    } else if (m.type === "file") {
      stop()
      const t = performance.now()
      const totalSec = m.x.length / 16000
      const f = create((l, err, n) => x!.tinyasr_file_new(models[m.file], l, BEAM, err, n), m.lang)
      const drain = () => {
        for (let r; (r = x!.tinyasr_file_next(f)); ) {
          postMessage({ type: "events", ev: [{ type: "commit", words: JSON.parse(str(r) || "[]") }] })
          postMessage({
            type: "progress",
            done: totalSec > 0 ? Math.min(1, x!.tinyasr_file_position(f) / totalSec) : 1,
          })
        }
      }
      for (let off = 0; off < m.x.length; off += 80000) {
        const ch = m.x.subarray(off, Math.min(off + 80000, m.x.length))
        withPcm(ch, (p) => x!.tinyasr_file_push(f, p, ch.length))
        drain()
      }
      x!.tinyasr_file_finish(f)
      drain()
      const lang = str(x!.tinyasr_file_lang(f))
      x!.tinyasr_file_free(f)
      postMessage({ type: "filedone", rtf: (performance.now() - t) / 1000 / Math.max(totalSec, 0.001), lang })
    }
  } catch (err) {
    postMessage({ type: "error", text: String(err instanceof Error ? err.stack || err.message : err) })
  }
}
