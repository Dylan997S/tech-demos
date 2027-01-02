import { loadPyodide, type PyodideAPI } from "pyodide"
import type { OutputTable, RunResult, WorkerRequest, WorkerResponse } from "../lib/types"

const PYODIDE_INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/"

const SETUP_SCRIPT = `
import json
import sys
import warnings
from io import StringIO

warnings.filterwarnings("ignore", category=DeprecationWarning)
try:
    from matplotlib import MatplotlibDeprecationWarning
    warnings.filterwarnings("ignore", category=MatplotlibDeprecationWarning)
except Exception:
    pass


__lab_tables = []

def show_table(obj, title="Table"):
    import pandas as pd
    if not isinstance(obj, pd.DataFrame):
        obj = pd.DataFrame(obj)
    frame = obj.copy()
    __lab_tables.append({
        "title": str(title),
        "columns": [str(c) for c in frame.columns.tolist()],
        "rows": frame.astype(str).fillna("").values.tolist(),
    })
    print(frame.to_string(index=False))

def __lab_reset_capture():
    global __lab_tables
    __lab_tables = []

def __lab_collect():
    import base64
    from io import BytesIO
    figures = []
    try:
        import matplotlib.pyplot as plt
        for num in plt.get_fignums():
            buf = BytesIO()
            plt.figure(num).savefig(buf, format="png", dpi=130, bbox_inches="tight", facecolor="white")
            figures.append(base64.b64encode(buf.getvalue()).decode("ascii"))
        plt.close("all")
    except Exception:
        pass
    return json.dumps({"figures": figures, "tables": list(__lab_tables)})
`

let pyodide: PyodideAPI | null = null
let bootPromise: Promise<void> | null = null

function post(message: WorkerResponse) {
  workerScope.postMessage(message)
}

async function boot(ordersCsv: string) {
  post({ type: "progress", message: "Loading Pyodide runtime…" })
  pyodide = await loadPyodide({ indexURL: PYODIDE_INDEX_URL })
  post({ type: "progress", message: "Loading NumPy, Pandas, and Matplotlib…" })
  await pyodide.loadPackage(["numpy", "pandas", "matplotlib", "micropip"])
  await pyodide.runPythonAsync(`
import matplotlib
matplotlib.use("AGG")
from pathlib import Path
Path("/home/pyodide/data").mkdir(parents=True, exist_ok=True)
`)
  pyodide.FS.writeFile("/home/pyodide/data/orders.csv", ordersCsv)
  await pyodide.runPythonAsync(SETUP_SCRIPT)
  post({ type: "ready" })
}

async function runCode(id: number, code: string) {
  if (!pyodide) {
    const result: RunResult = {
      stdout: "",
      stderr: "",
      figures: [],
      tables: [],
      elapsedMs: 0,
      error: "Runtime is not ready.",
    }
    post({ type: "result", id, result })
    return
  }

  let stdout = ""
  let stderr = ""
  pyodide.setStdout({
    batched: (text) => {
      stdout += text + "\n"
    },
  })
  pyodide.setStderr({
    batched: (text) => {
      stderr += text + "\n"
    },
  })

  const started = performance.now()
  let error: string | undefined
  try {
    await pyodide.loadPackagesFromImports(code)
    stdout = ""
    stderr = ""
    await pyodide.runPythonAsync("import matplotlib\nmatplotlib.use('AGG')\n__lab_reset_capture()")
    await pyodide.runPythonAsync(code)
  } catch (err) {
    error = err instanceof Error ? err.message : String(err)
    stderr += error + "\n"
  }

  let figures: string[] = []
  let tables: OutputTable[] = []
  try {
    const collected = pyodide.runPython("__lab_collect()") as string
    const parsed = JSON.parse(collected) as { figures: string[]; tables: OutputTable[] }
    figures = parsed.figures ?? []
    tables = parsed.tables ?? []
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    stderr += `Failed to collect figures/tables: ${message}\n`
  }

  const elapsedMs = Math.round(performance.now() - started)
  post({
    type: "result",
    id,
    result: {
      stdout: stdout.trimEnd(),
      stderr: stderr.trimEnd(),
      figures,
      tables,
      elapsedMs,
      error,
    },
  })
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
  postMessage: (message: WorkerResponse) => void
}

workerScope.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const message = event.data
  if (message.type === "init") {
    bootPromise = boot(message.ordersCsv).catch((err) => {
      const error = err instanceof Error ? err.message : String(err)
      post({ type: "boot-error", error })
    })
    return
  }
  if (message.type === "run") {
    void (bootPromise ?? Promise.resolve()).then(() => runCode(message.id, message.code))
  }
}
