import { removeBackground } from "@imgly/background-removal"
import {
  Download,
  ImagePlus,
  LoaderCircle,
  Scissors,
  Upload,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { CompareSlider } from "@/components/compare-slider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  compositeCutout,
  STUDIO_GRADIENTS,
  type BackdropMode,
  type StudioGradientId,
} from "@/lib/composite"
import { downloadBlob, downloadSequentially, pngName } from "@/lib/download"
import { SAMPLE_IMAGES } from "@/lib/samples"
import { cn } from "@/lib/utils"

type ItemStatus = "idle" | "processing" | "done" | "error"

type QueueItem = {
  id: string
  name: string
  sourceUrl: string
  ownedUrl: boolean
  cutoutUrl?: string
  status: ItemStatus
  error?: string
}

const BACKDROPS: Array<{ id: BackdropMode; label: string }> = [
  { id: "transparent", label: "Transparent" },
  { id: "white", label: "Pure white" },
  { id: "studio", label: "Studio" },
  { id: "custom", label: "Custom" },
]

function createSampleItems(): QueueItem[] {
  return SAMPLE_IMAGES.map((sample) => ({
    id: sample.id,
    name: sample.name,
    sourceUrl: sample.src,
    ownedUrl: false,
    status: "idle",
  }))
}

function isImageFile(file: File) {
  return file.type.startsWith("image/")
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<QueueItem[]>(createSampleItems)
  const [selectedId, setSelectedId] = useState(SAMPLE_IMAGES[0].id)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState("Ready")
  const [compare, setCompare] = useState(50)
  const [backdrop, setBackdrop] = useState<BackdropMode>("transparent")
  const [customColor, setCustomColor] = useState("#dbeafe")
  const [studioGradient, setStudioGradient] = useState<StudioGradientId>("ivory")
  const [padding, setPadding] = useState(true)
  const [shadow, setShadow] = useState(true)
  const [previewUrl, setPreviewUrl] = useState<string>()
  const [previewError, setPreviewError] = useState<string>()

  const selected = items.find((item) => item.id === selectedId) ?? items[0]
  const processedCount = items.filter((item) => item.status === "done").length

  useEffect(() => {
    let cancelled = false
    let nextUrl: string | undefined

    async function renderPreview() {
      if (!selected?.cutoutUrl) {
        setPreviewUrl(undefined)
        return
      }
      try {
        const blob = await compositeCutout({
          cutoutUrl: selected.cutoutUrl,
          backdrop,
          customColor,
          studioGradient,
          padding,
          shadow,
        })
        if (cancelled) return
        nextUrl = URL.createObjectURL(blob)
        setPreviewUrl((current) => {
          if (current) URL.revokeObjectURL(current)
          return nextUrl
        })
        setPreviewError(undefined)
      } catch (error) {
        if (!cancelled) {
          setPreviewError(error instanceof Error ? error.message : "Preview failed.")
        }
      }
    }

    void renderPreview()
    return () => {
      cancelled = true
    }
  }, [selected?.cutoutUrl, backdrop, customColor, studioGradient, padding, shadow])

  const previewBackdropClass = useMemo(() => {
    if (backdrop === "transparent") return "checkerboard"
    if (backdrop === "white") return "bg-white"
    return "bg-muted"
  }, [backdrop])

  function addFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter(isImageFile)
    if (files.length === 0) return

    const nextItems = files.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      sourceUrl: URL.createObjectURL(file),
      ownedUrl: true,
      status: "idle" as const,
    }))

    setItems((current) => [...nextItems, ...current])
    setSelectedId(nextItems[0].id)
  }

  async function processItem(item: QueueItem, index: number, total: number) {
    setItems((current) =>
      current.map((entry) =>
        entry.id === item.id ? { ...entry, status: "processing", error: undefined } : entry,
      ),
    )
    setProgressLabel(
      total > 1
        ? `Removing background ${index + 1} of ${total}`
        : "Removing background",
    )

    const sourceResponse = await fetch(item.sourceUrl)
    if (!sourceResponse.ok) {
      throw new Error(`Could not read ${item.name}.`)
    }
    const sourceBlob = await sourceResponse.blob()

    const blob = await removeBackground(sourceBlob, {
      device: "cpu",
      model: "isnet_fp16",
      output: { format: "image/png", quality: 0.9 },
      progress: (key, current, max) => {
        const ratio = max > 0 ? current / max : 0
        const downloadShare = 35
        setProgress(Math.min(90, Math.round(ratio * downloadShare)))
        setProgressLabel(
          key.includes("fetch")
            ? `Downloading local model assets (${Math.round(ratio * 100)}%)`
            : `Preparing ${key}`,
        )
      },
    })

    const cutoutUrl = URL.createObjectURL(blob)
    setItems((current) =>
      current.map((entry) => {
        if (entry.id !== item.id) return entry
        if (entry.cutoutUrl) URL.revokeObjectURL(entry.cutoutUrl)
        return { ...entry, cutoutUrl, status: "done" }
      }),
    )
  }

  async function runRemoval(targets: QueueItem[]) {
    if (busy || targets.length === 0) return
    setBusy(true)
    setProgress(4)
    setProgressLabel("Starting local background removal")

    try {
      for (const [index, item] of targets.entries()) {
        await processItem(item, index, targets.length)
        setProgress(Math.round(((index + 1) / targets.length) * 100))
      }
      setProgressLabel("Background removal complete")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Background removal failed."
      setItems((current) =>
        current.map((entry) =>
          entry.status === "processing"
            ? { ...entry, status: "error", error: message }
            : entry,
        ),
      )
      setProgressLabel(message)
    } finally {
      setBusy(false)
    }
  }

  async function exportSelected() {
    if (!selected?.cutoutUrl) return
    const blob = await compositeCutout({
      cutoutUrl: selected.cutoutUrl,
      backdrop,
      customColor,
      studioGradient,
      padding,
      shadow,
    })
    downloadBlob(blob, pngName(selected.name))
  }

  async function exportAll() {
    const ready = items.filter((item) => item.cutoutUrl)
    const files = []
    for (const item of ready) {
      const blob = await compositeCutout({
        cutoutUrl: item.cutoutUrl!,
        backdrop,
        customColor,
        studioGradient,
        padding,
        shadow,
      })
      files.push({ blob, filename: pngName(item.name) })
    }
    await downloadSequentially(files)
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Badge>Local studio</Badge>
            <h1 className="font-heading text-3xl tracking-wide uppercase sm:text-4xl">
              Product Background Remover
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Drop a product photo, remove the background in your browser, then
              export a studio PNG. No account, no API key, and no image upload.
            </p>
          </div>
          <p className="text-xs tracking-wide text-muted-foreground uppercase">
            IMG.LY library · AGPL-3.0
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <section className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Workspace</CardTitle>
              <CardDescription>
                Start with a bundled sample or drop one or more product images.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                data-testid="dropzone"
                onDragEnter={(event) => {
                  event.preventDefault()
                  setDragging(true)
                }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setDragging(false)
                  addFiles(event.dataTransfer.files)
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 border border-dashed px-4 py-8 text-center",
                  dragging ? "border-foreground bg-muted" : "border-border",
                )}
              >
                <Upload className="size-5" />
                <div>
                  <p className="text-sm font-medium">Drag and drop product images</p>
                  <p className="text-xs text-muted-foreground">
                    PNG, JPG, or WEBP. Single files and batches both work.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  data-testid="file-input"
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    if (event.target.files) addFiles(event.target.files)
                    event.target.value = ""
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus />
                  Choose images
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {SAMPLE_IMAGES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    data-testid={`sample-${sample.id}`}
                    onClick={() => setSelectedId(sample.id)}
                    className={cn(
                      "overflow-hidden text-left ring-1 ring-foreground/10",
                      selectedId === sample.id && "ring-2 ring-foreground",
                    )}
                  >
                    <img
                      src={sample.src}
                      alt={sample.name}
                      className="aspect-square w-full object-cover"
                    />
                    <span className="block px-2 py-2 text-[0.625rem] font-semibold tracking-widest uppercase">
                      {sample.name}
                    </span>
                  </button>
                ))}
              </div>

              {items.length > SAMPLE_IMAGES.length ? (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {items
                    .filter((item) => item.ownedUrl)
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={cn(
                          "w-20 shrink-0 overflow-hidden ring-1 ring-foreground/10",
                          selectedId === item.id && "ring-2 ring-foreground",
                        )}
                      >
                        <img
                          src={item.sourceUrl}
                          alt={item.name}
                          className="aspect-square w-full object-cover"
                        />
                      </button>
                    ))}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  data-testid="remove-background"
                  disabled={busy || !selected}
                  onClick={() => selected && void runRemoval([selected])}
                >
                  {busy ? <LoaderCircle className="animate-spin" /> : <Scissors />}
                  Remove background
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  data-testid="remove-all"
                  disabled={busy || items.length === 0}
                  onClick={() => void runRemoval(items)}
                >
                  Remove all
                </Button>
              </div>

              <div className="space-y-2" data-testid="progress-panel">
                <div className="flex items-center justify-between gap-3 text-xs tracking-wide uppercase">
                  <span>{progressLabel}</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Before / after</CardTitle>
              <CardDescription>
                Drag the slider to compare the original photo with the composited result.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selected?.cutoutUrl && previewUrl ? (
                <CompareSlider
                  beforeSrc={selected.sourceUrl}
                  afterSrc={previewUrl}
                  afterTransparent={backdrop === "transparent"}
                  value={compare}
                  onChange={setCompare}
                />
              ) : selected ? (
                <div
                  className={cn(
                    "relative aspect-square overflow-hidden ring-1 ring-foreground/10",
                    previewBackdropClass,
                  )}
                >
                  <img
                    src={selected.sourceUrl}
                    alt={selected.name}
                    className="size-full object-contain"
                    data-testid="original-preview"
                  />
                </div>
              ) : null}
              {selected?.error ? (
                <p className="mt-3 text-sm text-destructive">{selected.error}</p>
              ) : null}
              {previewError ? (
                <p className="mt-3 text-sm text-destructive">{previewError}</p>
              ) : null}
            </CardContent>
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Backdrop</CardTitle>
              <CardDescription>
                Composite the cutout onto a studio surface before export.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {BACKDROPS.map((option) => (
                  <Button
                    key={option.id}
                    type="button"
                    variant={backdrop === option.id ? "default" : "outline"}
                    data-testid={`backdrop-${option.id}`}
                    onClick={() => setBackdrop(option.id)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>

              {backdrop === "studio" ? (
                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_GRADIENTS.map((gradient) => (
                    <button
                      key={gradient.id}
                      type="button"
                      data-testid={`gradient-${gradient.id}`}
                      onClick={() => setStudioGradient(gradient.id)}
                      className={cn(
                        "h-12 ring-1 ring-foreground/10",
                        studioGradient === gradient.id && "ring-2 ring-foreground",
                      )}
                      style={{
                        background: `linear-gradient(${gradient.from}, ${gradient.to})`,
                      }}
                    >
                      <span className="sr-only">{gradient.label}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {backdrop === "custom" ? (
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="custom-color">Solid color</Label>
                  <input
                    id="custom-color"
                    data-testid="custom-color"
                    type="color"
                    value={customColor}
                    onChange={(event) => setCustomColor(event.target.value)}
                    className="h-10 w-16 cursor-pointer border bg-transparent"
                  />
                </div>
              ) : null}

              <Separator />

              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="padding-toggle">Padding</Label>
                <Switch
                  id="padding-toggle"
                  data-testid="padding-toggle"
                  checked={padding}
                  onCheckedChange={setPadding}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="shadow-toggle">Drop shadow</Label>
                <Switch
                  id="shadow-toggle"
                  data-testid="shadow-toggle"
                  checked={shadow}
                  onCheckedChange={setShadow}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Export</CardTitle>
              <CardDescription>
                {processedCount} of {items.length} images are ready to download.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                type="button"
                className="w-full"
                data-testid="download-png"
                disabled={!selected?.cutoutUrl}
                onClick={() => void exportSelected()}
              >
                <Download />
                Download PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                data-testid="download-all"
                disabled={processedCount === 0}
                onClick={() => void exportAll()}
              >
                Download all processed
              </Button>
            </CardContent>
          </Card>
        </aside>
      </main>
    </div>
  )
}
