import type { RunResult, RuntimeStatus, WorkerResponse } from "@/lib/types"

type Listener = {
  onStatus?: (status: RuntimeStatus, detail?: string) => void
  onProgress?: (message: string) => void
}

export class PyodideRuntime {
  private worker: Worker | null = null
  private nextId = 1
  private pending = new Map<number, (result: RunResult) => void>()
  private status: RuntimeStatus = "booting"
  private ordersCsv: string
  private listener: Listener

  constructor(ordersCsv: string, listener: Listener = {}) {
    this.ordersCsv = ordersCsv
    this.listener = listener
  }

  getStatus() {
    return this.status
  }

  start() {
    this.terminateWorker()
    this.setStatus("booting", "Starting Python worker…")
    this.worker = new Worker(new URL("../workers/pyodide.worker.ts", import.meta.url), {
      type: "module",
    })
    this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data
      if (message.type === "progress") {
        this.listener.onProgress?.(message.message)
        this.setStatus("booting", message.message)
        return
      }
      if (message.type === "ready") {
        this.setStatus("ready", "Python runtime ready")
        return
      }
      if (message.type === "boot-error") {
        this.setStatus("error", message.error)
        return
      }
      if (message.type === "result") {
        const resolve = this.pending.get(message.id)
        this.pending.delete(message.id)
        this.setStatus("ready")
        resolve?.(message.result)
      }
    }
    this.worker.onerror = (event) => {
      this.setStatus("error", event.message || "Worker failed")
    }
    this.worker.postMessage({ type: "init", ordersCsv: this.ordersCsv })
  }

  async run(code: string): Promise<RunResult> {
    if (!this.worker || this.status === "booting") {
      await this.waitUntilReady()
    }
    if (!this.worker) {
      throw new Error("Runtime is not available")
    }
    const id = this.nextId++
    this.setStatus("running")
    return new Promise((resolve) => {
      this.pending.set(id, resolve)
      this.worker?.postMessage({ type: "run", id, code })
    })
  }

  stop() {
    const interrupted: RunResult = {
      stdout: "",
      stderr: "Execution stopped. Runtime was reset.",
      figures: [],
      tables: [],
      elapsedMs: 0,
      error: "stopped",
    }
    for (const resolve of this.pending.values()) {
      resolve(interrupted)
    }
    this.pending.clear()
    this.start()
  }

  reset() {
    this.stop()
  }

  dispose() {
    this.terminateWorker()
  }

  private waitUntilReady() {
    if (this.status === "ready" || this.status === "running") {
      return Promise.resolve()
    }
    return new Promise<void>((resolve, reject) => {
      const started = Date.now()
      const timer = window.setInterval(() => {
        if (this.status === "ready") {
          window.clearInterval(timer)
          resolve()
        } else if (this.status === "error") {
          window.clearInterval(timer)
          reject(new Error("Runtime failed to start"))
        } else if (Date.now() - started > 120000) {
          window.clearInterval(timer)
          reject(new Error("Timed out waiting for Pyodide"))
        }
      }, 50)
    })
  }

  private terminateWorker() {
    this.worker?.terminate()
    this.worker = null
  }

  private setStatus(status: RuntimeStatus, detail?: string) {
    this.status = status
    this.listener.onStatus?.(status, detail)
  }
}
