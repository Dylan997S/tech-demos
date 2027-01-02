export type RuntimeStatus = "booting" | "ready" | "running" | "error"

export type OutputTable = {
  title: string
  columns: string[]
  rows: string[][]
}

export type RunResult = {
  stdout: string
  stderr: string
  figures: string[]
  tables: OutputTable[]
  elapsedMs: number
  error?: string
}

export type SavedSnippet = {
  id: string
  name: string
  code: string
  updatedAt: number
}

export type WorkerRequest =
  | { type: "init"; ordersCsv: string }
  | { type: "run"; id: number; code: string }

export type WorkerResponse =
  | { type: "progress"; message: string }
  | { type: "ready" }
  | { type: "boot-error"; error: string }
  | { type: "result"; id: number; result: RunResult }
