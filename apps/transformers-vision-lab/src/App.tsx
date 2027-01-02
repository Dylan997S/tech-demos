import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SAMPLE_IMAGES } from "@/lib/samples"
import {
  TASK_MODELS,
  colorizeDepth,
  detectDevice,
  formatBytes,
  loadTaskPipeline,
  runDepth,
  runDetection,
  runForeground,
  type Detection,
  type DeviceKind,
  type HubHost,
  type LoadProgress,
  type VisionTask,
} from "@/lib/vision"
import type { RawImage } from "@huggingface/transformers"

const BOX_COLORS = [
  "#2563eb",
  "#dc2626",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#4f46e5",
]

function boxPercent(value: number) {
  return value <= 1 ? value * 100 : value
}

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)
  const runIdRef = useRef(0)

  const [task, setTask] = useState<VisionTask>("detect")
  const [imageSrc, setImageSrc] = useState(SAMPLE_IMAGES[0].src)
  const [imageLabel, setImageLabel] = useState(SAMPLE_IMAGES[0].title)
  const [device, setDevice] = useState<DeviceKind>("wasm")
  const [hubHost, setHubHost] = useState<HubHost>("huggingface")
  const [threshold, setThreshold] = useState(0.7)
  const [reveal, setReveal] = useState(50)
  const [selectedBox, setSelectedBox] = useState<number | null>(null)
  const [detections, setDetections] = useState<Detection[]>([])
  const [depthUrl, setDepthUrl] = useState<string | null>(null)
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("Ready")
  const [progress, setProgress] = useState<LoadProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const visibleDetections = useMemo(
    () => detections.filter((item) => item.score >= threshold),
    [detections, threshold],
  )

  const clearOutputs = () => {
    setDetections([])
    setSelectedBox(null)
    setDepthUrl((current) => {
      if (current) URL.revokeObjectURL(current)
      return null
    })
    setCutoutUrl((current) => {
      if (current) URL.revokeObjectURL(current)
      return null
    })
  }

  const selectImage = (src: string, label: string) => {
    clearOutputs()
    setImageSrc(src)
    setImageLabel(label)
    setError(null)
  }

  const onFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file || !file.type.startsWith("image/")) {
      setError("Please choose an image file.")
      return
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const url = URL.createObjectURL(file)
    objectUrlRef.current = url
    selectImage(url, file.name)
  }

  const runCurrentTask = useCallback(async () => {
    const runId = ++runIdRef.current
    setBusy(true)
    setError(null)
    setStatus(`Loading ${TASK_MODELS[task].label}`)
    setProgress({ status: "Starting", progress: 0 })

    try {
      const preferred = await detectDevice()
      const { pipe, device: usedDevice } = await loadTaskPipeline(
        task,
        preferred,
        hubHost,
        (info) => {
          if (runId !== runIdRef.current) return
          setProgress(info)
          setStatus(info.status)
        },
      )
      if (runId !== runIdRef.current) return
      setDevice(usedDevice)
      setStatus("Running inference")
      setProgress({ status: "Running inference", progress: 100 })

      if (task === "detect") {
        const output = await runDetection(pipe, imageSrc)
        if (runId !== runIdRef.current) return
        setDetections(output)
      } else if (task === "depth") {
        const depth = await runDepth(pipe, imageSrc)
        if (runId !== runIdRef.current) return
        const canvas = document.createElement("canvas")
        colorizeDepth(depth, canvas)
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png"),
        )
        if (!blob) throw new Error("Could not render the depth map.")
        setDepthUrl((current) => {
          if (current) URL.revokeObjectURL(current)
          return URL.createObjectURL(blob)
        })
      } else {
        const cutout = (await runForeground(pipe, imageSrc)) as RawImage
        const blob = (await cutout.toBlob("image/png")) as Blob
        if (runId !== runIdRef.current) return
        setCutoutUrl((current) => {
          if (current) URL.revokeObjectURL(current)
          return URL.createObjectURL(blob)
        })
      }

      if (runId !== runIdRef.current) return
      setStatus("Done")
      setProgress(null)
    } catch (err) {
      if (runId !== runIdRef.current) return
      const message = err instanceof Error ? err.message : String(err)
      setError(message)
      setStatus("Failed")
    } finally {
      if (runId === runIdRef.current) setBusy(false)
    }
  }, [hubHost, imageSrc, task])

  useEffect(() => {
    void detectDevice().then(setDevice)
  }, [])

  useEffect(() => {
    setBusy(true)
    setStatus(`Loading ${TASK_MODELS[task].label}`)
    void runCurrentTask()
  }, [runCurrentTask, task])

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  const downloadCutout = () => {
    if (!cutoutUrl) return
    const link = document.createElement("a")
    link.href = cutoutUrl
    link.download = "foreground.png"
    link.click()
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-base font-medium tracking-tight">
              Transformers Vision Lab
            </h1>
            <p className="text-xs text-muted-foreground">
              Local object detection, depth, and foreground extraction in the
              browser.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" data-testid="device-badge">
              {device === "webgpu" ? "WebGPU" : "WASM"}
            </Badge>
            <Badge variant="secondary">{TASK_MODELS[task].label}</Badge>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" data-testid="settings-button">
                  Settings
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Model downloads</DialogTitle>
                  <DialogDescription>
                    Weights load from Hugging Face and stay in this browser.
                    Switch the mirror if huggingface.co is unreachable.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                  <div>
                    <Label htmlFor="hf-mirror">Use hf-mirror.com</Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Hugging Face mirror for mainland China.
                    </p>
                  </div>
                  <Switch
                    id="hf-mirror"
                    data-testid="hf-mirror-toggle"
                    checked={hubHost === "hf-mirror"}
                    onCheckedChange={(checked) =>
                      setHubHost(checked ? "hf-mirror" : "huggingface")
                    }
                  />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Image</CardTitle>
              <CardDescription>
                Bundled samples load immediately. You can also drop a local
                photo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div
                data-testid="dropzone"
                className={`rounded-lg border border-dashed p-3 text-center ${
                  dragOver ? "border-foreground bg-muted" : "border-border"
                }`}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setDragOver(false)
                  onFiles(event.dataTransfer.files)
                }}
              >
                <p className="text-xs text-muted-foreground">
                  Drag and drop an image, or
                </p>
                <Button
                  className="mt-2"
                  variant="outline"
                  data-testid="upload-button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file
                </Button>
                <input
                  ref={fileInputRef}
                  data-testid="file-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => onFiles(event.target.files)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SAMPLE_IMAGES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    data-testid={`sample-${sample.id}`}
                    onClick={() => selectImage(sample.src, sample.title)}
                    className={`overflow-hidden rounded-md ring-1 ${
                      imageSrc === sample.src
                        ? "ring-foreground"
                        : "ring-foreground/10"
                    }`}
                  >
                    <img
                      src={sample.src}
                      alt={sample.title}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <span className="block px-1.5 py-1 text-left text-[11px]">
                      {sample.title}
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Task</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Tabs
                value={task}
                onValueChange={(value) => {
                  clearOutputs()
                  setTask(value as VisionTask)
                }}
              >
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="detect" data-testid="task-detect">
                    Detect
                  </TabsTrigger>
                  <TabsTrigger value="depth" data-testid="task-depth">
                    Depth
                  </TabsTrigger>
                  <TabsTrigger value="foreground" data-testid="task-foreground">
                    Cutout
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {task === "detect" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="threshold">Confidence</Label>
                    <span data-testid="threshold-value">
                      {Math.round(threshold * 100)}%
                    </span>
                  </div>
                  <Slider
                    id="threshold"
                    data-testid="threshold-slider"
                    min={0.3}
                    max={0.95}
                    step={0.01}
                    value={[threshold]}
                    onValueChange={(value) => setThreshold(value[0] ?? 0.7)}
                  />
                </div>
              )}

              {task === "depth" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="reveal">Reveal depth</Label>
                    <span>{reveal}%</span>
                  </div>
                  <Slider
                    id="reveal"
                    data-testid="depth-slider"
                    min={0}
                    max={100}
                    step={1}
                    value={[reveal]}
                    onValueChange={(value) => setReveal(value[0] ?? 50)}
                  />
                </div>
              )}

              {task === "foreground" && (
                <Button
                  className="w-full"
                  variant="outline"
                  data-testid="download-png"
                  disabled={!cutoutUrl}
                  onClick={downloadCutout}
                >
                  Download PNG
                </Button>
              )}

              <Button
                className="w-full"
                data-testid="run-button"
                disabled={busy}
                onClick={() => void runCurrentTask()}
              >
                {busy ? "Working…" : "Run again"}
              </Button>
            </CardContent>
          </Card>
        </aside>

        <section className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>{imageLabel}</CardTitle>
                <CardDescription data-testid="status-text">
                  {status}
                </CardDescription>
              </div>
              {busy && (
                <Badge variant="secondary" data-testid="busy-badge">
                  Running
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {(busy || progress) && (
                <div className="space-y-1" data-testid="progress-panel">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{progress?.file ?? progress?.status ?? "Working"}</span>
                    <span>
                      {Math.round(progress?.progress ?? 0)}%
                      {progress?.loaded
                        ? ` · ${formatBytes(progress.loaded)}${
                            progress.total
                              ? ` / ${formatBytes(progress.total)}`
                              : ""
                          }`
                        : ""}
                    </span>
                  </div>
                  <Progress
                    value={progress?.progress ?? 0}
                    data-testid="load-progress"
                  />
                </div>
              )}

              {error && (
                <div
                  className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                  data-testid="error-banner"
                >
                  {error}
                </div>
              )}

              <div
                className="relative overflow-hidden rounded-lg bg-muted"
                data-testid="result-stage"
              >
                {task === "detect" && (
                  <div
                    className="relative mx-auto w-fit max-w-full"
                    data-testid="detect-view"
                  >
                    <img
                      src={imageSrc}
                      alt={imageLabel}
                      className="block max-h-[70vh] max-w-full"
                    />
                    {visibleDetections.map((item, index) => {
                      const color = BOX_COLORS[index % BOX_COLORS.length]
                      const active = selectedBox === index
                      return (
                        <button
                          key={`${item.label}-${index}`}
                          type="button"
                          data-testid="detection-box"
                          className="absolute border-2 text-left"
                          style={{
                            left: `${boxPercent(item.box.xmin)}%`,
                            top: `${boxPercent(item.box.ymin)}%`,
                            width: `${boxPercent(item.box.xmax) - boxPercent(item.box.xmin)}%`,
                            height: `${boxPercent(item.box.ymax) - boxPercent(item.box.ymin)}%`,
                            borderColor: color,
                            background: active ? `${color}33` : "transparent",
                          }}
                          onClick={() => setSelectedBox(index)}
                        >
                          <span
                            className="absolute -top-5 left-0 rounded-sm px-1 text-[10px] text-white"
                            style={{ background: color }}
                          >
                            {item.label} {Math.round(item.score * 100)}%
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {task === "depth" && (
                  <div
                    className="grid gap-3 p-3 md:grid-cols-2"
                    data-testid="depth-view"
                  >
                    <figure>
                      <img
                        src={imageSrc}
                        alt={imageLabel}
                        className="max-h-[60vh] w-full rounded-md object-contain"
                      />
                      <figcaption className="mt-1 text-xs text-muted-foreground">
                        Original
                      </figcaption>
                    </figure>
                    <figure>
                      {depthUrl ? (
                        <img
                          src={depthUrl}
                          alt="Depth map"
                          data-testid="depth-map"
                          className="max-h-[60vh] w-full rounded-md object-contain"
                        />
                      ) : (
                        <div className="flex min-h-48 items-center justify-center text-xs text-muted-foreground">
                          Depth map appears here
                        </div>
                      )}
                      <figcaption className="mt-1 text-xs text-muted-foreground">
                        Depth map
                      </figcaption>
                    </figure>
                    {depthUrl && (
                      <div className="relative mx-auto w-fit max-w-full md:col-span-2">
                        <img
                          src={imageSrc}
                          alt=""
                          className="block max-h-[40vh] max-w-full rounded-md"
                        />
                        <img
                          src={depthUrl}
                          alt=""
                          data-testid="depth-reveal"
                          className="absolute inset-0 h-full w-full rounded-md object-fill"
                          style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {task === "foreground" && (
                  <div
                    className="grid gap-3 p-3 md:grid-cols-2"
                    data-testid="foreground-view"
                  >
                    <figure>
                      <img
                        src={imageSrc}
                        alt={imageLabel}
                        className="max-h-[60vh] w-full rounded-md object-contain"
                      />
                      <figcaption className="mt-1 text-xs text-muted-foreground">
                        Original
                      </figcaption>
                    </figure>
                    <figure
                      className="rounded-md"
                      style={{
                        backgroundImage:
                          "linear-gradient(45deg,#e5e5e5 25%,transparent 25%),linear-gradient(-45deg,#e5e5e5 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e5e5e5 75%),linear-gradient(-45deg,transparent 75%,#e5e5e5 75%)",
                        backgroundSize: "16px 16px",
                        backgroundPosition: "0 0,0 8px,8px -8px,-8px 0",
                      }}
                    >
                      {cutoutUrl ? (
                        <img
                          src={cutoutUrl}
                          alt="Foreground cutout"
                          data-testid="cutout-image"
                          className="max-h-[60vh] w-full object-contain"
                        />
                      ) : (
                        <div className="flex min-h-48 items-center justify-center text-xs text-muted-foreground">
                          Cutout appears here
                        </div>
                      )}
                      <figcaption className="mt-1 text-xs text-muted-foreground">
                        Foreground overlay
                      </figcaption>
                    </figure>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {task === "detect" && (
            <Card size="sm">
              <CardHeader>
                <CardTitle>Labels</CardTitle>
                <CardDescription>
                  {visibleDetections.length} object
                  {visibleDetections.length === 1 ? "" : "s"} at or above{" "}
                  {Math.round(threshold * 100)}% confidence.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1" data-testid="label-list">
                  {visibleDetections.length === 0 && (
                    <li className="text-xs text-muted-foreground">
                      No detections at this threshold.
                    </li>
                  )}
                  {visibleDetections.map((item, index) => (
                    <li key={`${item.label}-${index}`}>
                      <button
                        type="button"
                        className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left ${
                          selectedBox === index ? "bg-muted" : "hover:bg-muted/60"
                        }`}
                        onClick={() => setSelectedBox(index)}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="size-2 rounded-full"
                            style={{
                              background: BOX_COLORS[index % BOX_COLORS.length],
                            }}
                          />
                          {item.label}
                        </span>
                        <span className="text-muted-foreground">
                          {Math.round(item.score * 100)}%
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Separator />
          <p className="text-xs text-muted-foreground">
            Inference runs locally with Transformers.js and ONNX Runtime Web. No
            API keys, no backend, and no image upload to a server.
          </p>
        </section>
      </main>
    </div>
  )
}

export default App
