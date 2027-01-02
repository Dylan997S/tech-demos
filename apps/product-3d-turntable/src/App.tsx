import { useMemo, useRef, useState, type ReactNode } from "react"
import { Camera, DownloadSimple, Pause, Play, VideoCamera } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DEFAULT_LOOK,
  LIGHTING_PRESETS,
  MATERIAL_PRESETS,
  MODELS,
  lookFromMaterialPreset,
} from "@/studio/presets"
import { StudioScene } from "@/studio/StudioScene"
import {
  downloadExport,
  exportPngSnapshot,
  exportTurntableVideo,
  type TurntableExportResult,
} from "@/studio/exportMedia"
import type {
  LightingPresetId,
  MaterialPresetId,
  ModelId,
  StudioHandle,
  StudioLook,
} from "@/studio/types"

function sliderValue(value: number | readonly number[]) {
  return Array.isArray(value) ? value[0] : value
}

function Field({
  label,
  value,
  children,
}: {
  label: string
  value?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Label>{label}</Label>
        {value ? <span className="text-[11px] text-muted-foreground">{value}</span> : null}
      </div>
      {children}
    </div>
  )
}

export default function App() {
  const studioRef = useRef<StudioHandle>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [look, setLook] = useState<StudioLook>(DEFAULT_LOOK)
  const [captureMode, setCaptureMode] = useState(false)
  const [busy, setBusy] = useState<"png" | "video" | null>(null)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pngUrl, setPngUrl] = useState<string | null>(null)
  const [video, setVideo] = useState<TurntableExportResult | null>(null)

  const modelMeta = useMemo(
    () => MODELS.find((item) => item.id === look.model) ?? MODELS[0],
    [look.model],
  )

  function updateLook(patch: Partial<StudioLook>) {
    setLook((current) => ({ ...current, ...patch }))
  }

  async function handlePngExport() {
    const canvas = studioRef.current?.getCanvas()
    if (!canvas) return
    setBusy("png")
    setError(null)
    try {
      const blob = await exportPngSnapshot(canvas)
      setPngUrl((current) => {
        if (current) URL.revokeObjectURL(current)
        return URL.createObjectURL(blob)
      })
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
      })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "PNG export failed")
    } finally {
      setBusy(null)
    }
  }

  async function handleVideoExport() {
    const studio = studioRef.current
    if (!studio) return
    setBusy("video")
    setError(null)
    setProgress(0)
    setProgressLabel("Preparing turntable…")
    setCaptureMode(true)
    const previousSpin = look.spinning
    updateLook({ spinning: false })

    try {
      await studio.waitForFrame()
      const result = await exportTurntableVideo({
        onProgress: (value, label) => {
          setProgress(Math.round(value * 100))
          setProgressLabel(label)
        },
        captureFrame: async (index, total) => {
          studio.setAngle((index / total) * Math.PI * 2)
          await studio.waitForFrame()
          await studio.waitForFrame()
          const canvas = studio.getCanvas()
          if (!canvas) throw new Error("Studio canvas is not ready")
          return canvas
        },
      })
      setVideo((current) => {
        if (current) {
          URL.revokeObjectURL(current.mp4Url)
          URL.revokeObjectURL(current.gifUrl)
        }
        return result
      })
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
      })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Video export failed")
    } finally {
      setCaptureMode(false)
      updateLook({ spinning: previousSpin })
      setBusy(null)
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh lg:flex-row">
      <section className="relative flex min-h-[52svh] flex-1 flex-col">
        <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4">
          <div>
            <p className="text-[11px] tracking-[0.22em] text-foreground/70 uppercase">
              Product studio
            </p>
            <h1 className="mt-1 text-lg font-medium">3D Turntable</h1>
            <p className="mt-1 max-w-sm text-xs text-foreground/70">{modelMeta.hint}</p>
          </div>
        </header>
        <div className="min-h-0 flex-1" data-testid="studio-viewport">
          <StudioScene ref={studioRef} look={look} captureMode={captureMode} />
        </div>
      </section>

      <aside className="flex w-full flex-col border-t border-border lg:h-svh lg:w-[360px] lg:border-t-0 lg:border-l">
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <Field label="Model">
            <Tabs
              value={look.model}
              onValueChange={(value) => updateLook({ model: value as ModelId })}
            >
              <TabsList className="grid h-auto w-full grid-cols-3">
                {MODELS.map((model) => (
                  <TabsTrigger
                    key={model.id}
                    value={model.id}
                    data-testid={`model-${model.id}`}
                    className="px-1 text-[10px]"
                  >
                    {model.label.replace("Ceramic ", "").replace("Beaded ", "")}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </Field>

          <Separator />

          <Field label="Material">
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(MATERIAL_PRESETS) as MaterialPresetId[]).map((id) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={look.materialPreset === id ? "default" : "outline"}
                  data-testid={`material-${id}`}
                  onClick={() => setLook((current) => lookFromMaterialPreset(current, id))}
                >
                  {MATERIAL_PRESETS[id].label}
                </Button>
              ))}
            </div>
          </Field>

          <Field label="Base color" value={look.color}>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={look.color}
                data-testid="color-base"
                aria-label="Base color"
                className="h-8 w-10 cursor-pointer border border-input bg-transparent p-0.5"
                onChange={(event) => updateLook({ color: event.target.value })}
              />
              <Input
                value={look.color}
                onChange={(event) => updateLook({ color: event.target.value })}
              />
            </div>
          </Field>

          <Field label="Roughness" value={look.roughness.toFixed(2)}>
            <Slider
              min={0}
              max={1}
              step={0.01}
              value={look.roughness}
              data-testid="roughness-slider"
              onValueChange={(value) => updateLook({ roughness: sliderValue(value) })}
            />
          </Field>

          <Field label="Metalness" value={look.metalness.toFixed(2)}>
            <Slider
              min={0}
              max={1}
              step={0.01}
              value={look.metalness}
              data-testid="metalness-slider"
              onValueChange={(value) => updateLook({ metalness: sliderValue(value) })}
            />
          </Field>

          <Separator />

          <Field label="Lighting">
            <div className="grid grid-cols-1 gap-1.5">
              {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map((id) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={look.lighting === id ? "default" : "outline"}
                  data-testid={`lighting-${id}`}
                  onClick={() => updateLook({ lighting: id })}
                >
                  {LIGHTING_PRESETS[id].label}
                </Button>
              ))}
            </div>
          </Field>

          <Field label="Backdrop" value={look.backdrop}>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={look.backdrop}
                data-testid="color-backdrop"
                aria-label="Backdrop color"
                className="h-8 w-10 cursor-pointer border border-input bg-transparent p-0.5"
                onChange={(event) => updateLook({ backdrop: event.target.value })}
              />
              <Input
                value={look.backdrop}
                onChange={(event) => updateLook({ backdrop: event.target.value })}
              />
            </div>
          </Field>

          <Separator />

          <Field label="Spin speed" value={look.spinSpeed.toFixed(2)}>
            <Slider
              min={0}
              max={1.6}
              step={0.01}
              value={look.spinSpeed}
              data-testid="spin-slider"
              onValueChange={(value) => updateLook({ spinSpeed: sliderValue(value) })}
            />
          </Field>

          <div className="flex items-center justify-between">
            <Label htmlFor="spin-toggle">Turntable spin</Label>
            <div className="flex items-center gap-2">
              {look.spinning ? <Play size={14} /> : <Pause size={14} />}
              <Switch
                id="spin-toggle"
                checked={look.spinning}
                data-testid="spin-toggle"
                onCheckedChange={(checked) => updateLook({ spinning: Boolean(checked) })}
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Button
              type="button"
              className="w-full"
              disabled={busy !== null}
              data-testid="export-png"
              onClick={() => void handlePngExport()}
            >
              <Camera />
              Export PNG Snapshot
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={busy !== null}
              data-testid="export-video"
              onClick={() => void handleVideoExport()}
            >
              <VideoCamera />
              Export 360° Turntable Video
            </Button>
          </div>

          {busy === "video" || progress > 0 ? (
            <div className="space-y-2" data-testid="export-progress">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{progressLabel || "Export"}</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          ) : null}

          {error ? (
            <p className="text-xs text-destructive" data-testid="export-error">
              {error}
            </p>
          ) : null}

          <div ref={resultsRef} className="space-y-4">
          {pngUrl ? (
            <div className="space-y-2" data-testid="png-preview">
              <p className="text-[11px] text-muted-foreground">PNG snapshot</p>
              <img src={pngUrl} alt="Exported product snapshot" className="w-full border border-border" />
            </div>
          ) : null}

          {video ? (
            <div className="space-y-2" data-testid="video-preview">
              <p className="text-[11px] text-muted-foreground">360° preview</p>
              <video
                src={video.mp4Url}
                controls
                loop
                autoPlay
                muted
                className="w-full border border-border bg-black"
                data-testid="video-player"
              />
              <img
                src={video.gifUrl}
                alt="Turntable GIF preview"
                className="w-full border border-border"
                data-testid="gif-preview"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-testid="download-mp4"
                  onClick={() => downloadExport(video.mp4, "product-turntable.mp4")}
                >
                  <DownloadSimple />
                  MP4
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-testid="download-gif"
                  onClick={() => downloadExport(video.gif, "product-turntable.gif")}
                >
                  <DownloadSimple />
                  GIF
                </Button>
              </div>
            </div>
          ) : null}
          </div>
        </div>
      </aside>
    </div>
  )
}
