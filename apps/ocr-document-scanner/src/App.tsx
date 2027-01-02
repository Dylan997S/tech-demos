import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Copy,
  Download,
  FileJson,
  ImagePlus,
  ScanText,
  Trash2,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { downloadText, fileToDataUrl, isImageFile, urlToDataUrl } from "@/lib/files"
import { recognizeImage, scaleBox } from "@/lib/ocr"
import {
  LANGUAGE_OPTIONS,
  SAMPLE_DOCS,
  type BoxKind,
  type OcrBox,
  type OcrLanguage,
  type OcrResult,
  type RecentScan,
} from "@/lib/ocr-types"
import { clearRecentScans, loadRecentScans, saveRecentScan } from "@/lib/storage"

function statusLabel(status: string): string {
  if (!status) return "Idle"
  return status.replace(/^\w/, (char) => char.toUpperCase())
}

const STAGE_RANGES: Record<string, [number, number]> = {
  "loading tesseract core": [0, 15],
  "initializing tesseract": [15, 30],
  "loading language traineddata": [30, 50],
  "initializing api": [50, 60],
  "recognizing text": [60, 99],
}

function overallProgress(status: string, stageProgress: number): number {
  const range = STAGE_RANGES[status]
  if (!range) return Math.round(stageProgress * 100)
  const [start, end] = range
  return Math.round(start + (end - start) * stageProgress)
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [language, setLanguage] = useState<OcrLanguage>("eng")
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [imageName, setImageName] = useState("Untitled scan")
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState("Drop, paste, or choose a sample to begin")
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<OcrResult | null>(null)
  const [editedText, setEditedText] = useState("")
  const [showOverlay, setShowOverlay] = useState(true)
  const [boxKind, setBoxKind] = useState<BoxKind>("word")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [recent, setRecent] = useState<RecentScan[]>(() => loadRecentScans())
  const [copied, setCopied] = useState(false)

  const boxes = useMemo(() => {
    if (!result) return []
    return boxKind === "word" ? result.words : result.lines
  }, [boxKind, result])

  const selectedBox = boxes.find((box) => box.id === selectedId) ?? null

  const runOcr = useCallback(
    async (src: string, name: string, lang: OcrLanguage) => {
      setBusy(true)
      setError(null)
      setSelectedId(null)
      setProgress(2)
      setStatus("Starting local OCR")
      try {
        const next = await recognizeImage(src, lang, (nextStatus, nextProgress) => {
          setStatus(statusLabel(nextStatus))
          setProgress(Math.max(2, overallProgress(nextStatus, nextProgress)))
        })
        setResult(next)
        setEditedText(next.text)
        setProgress(100)
        setStatus("Recognition complete")
        const storedImage = src.startsWith("data:") ? src : await urlToDataUrl(src)
        const scan: RecentScan = {
          id: `${Date.now()}`,
          name,
          createdAt: Date.now(),
          language: lang,
          text: next.text,
          confidence: next.confidence,
          imageDataUrl: storedImage,
          words: next.words,
          lines: next.lines,
          imageWidth: next.imageWidth,
          imageHeight: next.imageHeight,
        }
        setRecent(saveRecentScan(scan))
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "OCR failed"
        setError(message)
        setStatus("OCR failed")
      } finally {
        setBusy(false)
      }
    },
    [],
  )

  const loadImage = useCallback(
    async (src: string, name: string, lang = language, autoScan = true) => {
      setImageSrc(src)
      setImageName(name)
      setResult(null)
      setEditedText("")
      setSelectedId(null)
      setProgress(0)
      setStatus("Image loaded")
      if (autoScan) await runOcr(src, name, lang)
    },
    [language, runOcr],
  )

  const loadSample = useCallback(
    async (sampleId: string) => {
      const sample = SAMPLE_DOCS.find((item) => item.id === sampleId)
      if (!sample) return
      setLanguage(sample.language)
      await loadImage(sample.src, sample.name, sample.language, true)
    },
    [loadImage],
  )

  const onFiles = useCallback(
    async (files: FileList | File[] | null) => {
      const file = files?.[0]
      if (!isImageFile(file)) {
        setError("Please choose an image file")
        return
      }
      const dataUrl = await fileToDataUrl(file)
      await loadImage(dataUrl, file.name || "Uploaded image")
    },
    [loadImage],
  )

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile()
          if (file) {
            event.preventDefault()
            void onFiles([file])
          }
          return
        }
      }
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [onFiles])

  const exportPayload = () => ({
    name: imageName,
    language,
    confidence: result?.confidence ?? null,
    text: editedText,
    imageWidth: result?.imageWidth ?? null,
    imageHeight: result?.imageHeight ?? null,
    words: result?.words ?? [],
    lines: result?.lines ?? [],
  })

  const restoreScan = (scan: RecentScan) => {
    setLanguage(scan.language)
    setImageSrc(scan.imageDataUrl)
    setImageName(scan.name)
    setEditedText(scan.text)
    setResult({
      text: scan.text,
      confidence: scan.confidence,
      words: scan.words,
      lines: scan.lines,
      imageWidth: scan.imageWidth,
      imageHeight: scan.imageHeight,
    })
    setSelectedId(null)
    setProgress(100)
    setStatus("Restored from recent scans")
    setError(null)
  }

  return (
    <div
      className="min-h-svh bg-background"
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        void onFiles(event.dataTransfer.files)
      }}
    >
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ScanText className="size-5" />
              <h1 className="text-lg font-medium">OCR Document Scanner</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Local Tesseract.js OCR. No API keys, no uploads, fictional samples only.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={language}
              onValueChange={(value) => setLanguage(value as OcrLanguage)}
            >
              <SelectTrigger data-testid="language-select" className="min-w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              data-testid="run-ocr"
              disabled={!imageSrc || busy}
              onClick={() => imageSrc && void runOcr(imageSrc, imageName, language)}
            >
              {busy ? "Scanning…" : "Scan document"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="space-y-4">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Document</CardTitle>
              <CardDescription>
                Drag and drop an image, paste with Ctrl/Cmd+V, or open a bundled sample.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  data-testid="sample-english"
                  disabled={busy}
                  onClick={() => void loadSample("english")}
                >
                  English invoice
                </Button>
                <Button
                  variant="outline"
                  data-testid="sample-chinese"
                  disabled={busy}
                  onClick={() => void loadSample("chinese")}
                >
                  Chinese receipt
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => fileInputRef.current?.click()}>
                  <ImagePlus />
                  Upload image
                </Button>
                <input
                  ref={fileInputRef}
                  data-testid="file-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => void onFiles(event.target.files)}
                />
              </div>

              <div
                data-testid="dropzone"
                className={`relative overflow-hidden rounded-lg border border-dashed ${
                  dragging ? "border-primary bg-muted" : "border-border bg-muted/30"
                }`}
              >
                {imageSrc ? (
                  <div className="relative mx-auto w-full">
                    <img
                      data-testid="document-image"
                      src={imageSrc}
                      alt={imageName}
                      className="block h-auto w-full bg-white"
                    />
                    {showOverlay && result
                      ? boxes.map((box) => (
                          <button
                            key={box.id}
                            type="button"
                            data-testid="bbox"
                            data-box-id={box.id}
                            data-box-text={box.text}
                            title={`${box.text} (${Math.round(box.confidence)}%)`}
                            className={`absolute border ${
                              selectedId === box.id
                                ? "border-primary bg-primary/25"
                                : "border-sky-600/80 bg-sky-400/10 hover:bg-sky-400/25"
                            }`}
                            style={scaleBox(box.bbox, result.imageWidth, result.imageHeight)}
                            onClick={() => setSelectedId(box.id)}
                          />
                        ))
                      : null}
                  </div>
                ) : (
                  <div className="flex min-h-80 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
                    <ImagePlus className="size-8 text-muted-foreground" />
                    <p className="font-medium">Drop a document image here</p>
                    <p className="text-sm text-muted-foreground">
                      PNG, JPEG, or WebP. Clipboard paste also works.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    data-testid="overlay-toggle"
                    checked={showOverlay}
                    onCheckedChange={setShowOverlay}
                  />
                  Show bounding boxes
                </label>
                <Toggle
                  pressed={boxKind === "word"}
                  onPressedChange={() => setBoxKind("word")}
                  variant="outline"
                  size="sm"
                >
                  Words
                </Toggle>
                <Toggle
                  pressed={boxKind === "line"}
                  onPressedChange={() => setBoxKind("line")}
                  variant="outline"
                  size="sm"
                >
                  Lines
                </Toggle>
                {selectedBox ? (
                  <Badge variant="secondary" data-testid="selected-box">
                    {selectedBox.text} · {Math.round(selectedBox.confidence)}%
                  </Badge>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Extracted text</CardTitle>
              <CardDescription>
                Edit the result, then copy it or download TXT / JSON with coordinates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span data-testid="ocr-status">{status}</span>
                  <span data-testid="ocr-progress-value">{progress}%</span>
                </div>
                <Progress data-testid="ocr-progress" value={progress} />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge data-testid="ocr-confidence" variant="outline">
                    Confidence: {result ? `${result.confidence.toFixed(1)}%` : "—"}
                  </Badge>
                  <Badge variant="secondary">{language}</Badge>
                  {result ? (
                    <Badge variant="outline">
                      {result.words.length} words · {result.lines.length} lines
                    </Badge>
                  ) : null}
                </div>
                {error ? <p className="text-sm text-destructive">{error}</p> : null}
              </div>

              <Textarea
                data-testid="extracted-text"
                value={editedText}
                onChange={(event) => setEditedText(event.target.value)}
                placeholder="Recognized text will appear here."
                className="min-h-64 font-mono text-sm"
              />

              {selectedBox ? (
                <p className="rounded-md bg-muted px-3 py-2 text-sm" data-testid="highlighted-text">
                  Selected {selectedBox.kind}: <span className="font-medium">{selectedBox.text}</span>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Click a box on the document to highlight the matching word or line.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  data-testid="copy-text"
                  disabled={!editedText}
                  onClick={async () => {
                    await navigator.clipboard.writeText(editedText)
                    setCopied(true)
                    window.setTimeout(() => setCopied(false), 1500)
                  }}
                >
                  <Copy />
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Button
                  variant="outline"
                  data-testid="download-txt"
                  disabled={!editedText}
                  onClick={() => downloadText("ocr-scan.txt", editedText, "text/plain")}
                >
                  <Download />
                  Download .txt
                </Button>
                <Button
                  variant="outline"
                  data-testid="download-json"
                  disabled={!result}
                  onClick={() =>
                    downloadText(
                      "ocr-scan.json",
                      JSON.stringify(exportPayload(), null, 2),
                      "application/json",
                    )
                  }
                >
                  <FileJson />
                  Download .json
                </Button>
              </div>

              {result ? (
                <>
                  <Separator />
                  <ScrollArea className="h-40 rounded-md border">
                    <ul className="divide-y">
                      {boxes.map((box: OcrBox) => (
                        <li key={box.id}>
                          <button
                            type="button"
                            data-testid="text-token"
                            className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted ${
                              selectedId === box.id ? "bg-muted" : ""
                            }`}
                            onClick={() => setSelectedId(box.id)}
                          >
                            <span>{box.text}</span>
                            <span className="text-muted-foreground">
                              {Math.round(box.confidence)}%
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Recent scans</CardTitle>
                  <CardDescription>Saved in this browser with localStorage.</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={recent.length === 0}
                  onClick={() => {
                    clearRecentScans()
                    setRecent([])
                  }}
                >
                  <Trash2 />
                  Clear
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {recent.length === 0 ? (
                <p className="text-sm text-muted-foreground">No scans yet.</p>
              ) : (
                <ul className="space-y-2" data-testid="recent-scans">
                  {recent.map((scan) => (
                    <li key={scan.id}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left hover:bg-muted"
                        onClick={() => restoreScan(scan)}
                      >
                        <img
                          src={scan.imageDataUrl}
                          alt=""
                          className="h-12 w-10 rounded object-cover ring-1 ring-foreground/10"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{scan.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {scan.language} · {scan.confidence.toFixed(1)}% ·{" "}
                            {new Date(scan.createdAt).toLocaleString()}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  )
}
