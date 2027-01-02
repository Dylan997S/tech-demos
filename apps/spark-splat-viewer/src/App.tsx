import { useCallback, useMemo, useRef, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SparkViewer } from "@/viewer/SparkViewer"
import {
  DEFAULT_SETTINGS,
  SCENE_OPTIONS,
  type BackgroundTheme,
  type CameraMode,
  type CameraPreset,
  type SceneId,
  type ViewerHud,
  type ViewerSettings,
} from "@/viewer/types"

const BACKGROUNDS: { id: BackgroundTheme; label: string }[] = [
  { id: "void", label: "Void" },
  { id: "dusk", label: "Dusk" },
  { id: "studio", label: "Studio" },
  { id: "paper", label: "Paper" },
]

export default function App() {
  const [settings, setSettings] = useState<ViewerSettings>(DEFAULT_SETTINGS)
  const [customFile, setCustomFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [hud, setHud] = useState<ViewerHud>({
    splatCount: 0,
    fps: 0,
    ready: false,
    webgl2: false,
    status: "Starting renderer",
    error: null,
    sceneLabel: "Aurora Torus",
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const update = useCallback((patch: Partial<ViewerSettings>) => {
    setSettings((current) => ({ ...current, ...patch }))
  }, [])

  const onDropFiles = useCallback((files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    const name = file.name.toLowerCase()
    if (!name.endsWith(".splat") && !name.endsWith(".ply") && !name.endsWith(".spz")) {
      setHud((current) => ({
        ...current,
        error: "Drop a .splat, .ply, or .spz file",
      }))
      return
    }
    setCustomFile(file)
    setSettings((current) => ({ ...current, sceneId: "custom" }))
  }, [])

  const sceneButtons = useMemo(() => SCENE_OPTIONS, [])

  return (
    <div
      className="relative h-svh w-svw overflow-hidden bg-black text-foreground"
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        onDropFiles(event.dataTransfer.files)
      }}
    >
      <SparkViewer settings={settings} customFile={customFile} onHud={setHud} />

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 md:p-4">
        <div className="flex items-start justify-between gap-3">
          <Card className="pointer-events-auto w-[min(100%,22rem)] bg-background/85 backdrop-blur-md">
            <CardHeader className="gap-1">
              <CardTitle className="text-base">Spark Splat Viewer</CardTitle>
              <p className="text-xs text-muted-foreground">
                Orbit, fly through, and restyle Gaussian splat scenes in the browser.
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5">
                {sceneButtons.map((scene) => (
                  <Button
                    key={scene.id}
                    size="sm"
                    variant={settings.sceneId === scene.id && !customFile ? "default" : "outline"}
                    data-testid={`scene-${scene.id}`}
                    onClick={() => {
                      setCustomFile(null)
                      update({ sceneId: scene.id as SceneId })
                    }}
                  >
                    {scene.label}
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  data-testid="open-file"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Open file
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".splat,.ply,.spz"
                  className="hidden"
                  data-testid="file-input"
                  onChange={(event) => onDropFiles(event.target.files)}
                />
                <p className="self-center text-xs text-muted-foreground">
                  or drop .splat / .ply / .spz
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="pointer-events-auto bg-background/85 backdrop-blur-md">
            <CardContent className="flex items-center gap-2 py-3">
              <Badge variant="secondary" data-testid="hud-splats">
                {hud.splatCount.toLocaleString()} splats
              </Badge>
              <Badge variant="outline" data-testid="hud-fps">
                {hud.fps} FPS
              </Badge>
              <Badge variant={hud.webgl2 ? "secondary" : "destructive"} data-testid="hud-webgl">
                {hud.webgl2 ? "WebGL2" : "No WebGL2"}
              </Badge>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <Card className="pointer-events-auto w-[min(100%,22rem)] bg-background/85 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-sm">Camera</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ToggleGroup
                type="single"
                value={settings.cameraPreset}
                onValueChange={(value) => {
                  if (value) update({ cameraPreset: value as CameraPreset })
                }}
                variant="outline"
                size="sm"
                className="flex-wrap"
              >
                <ToggleGroupItem value="hero" data-testid="preset-hero">
                  Hero
                </ToggleGroupItem>
                <ToggleGroupItem value="top" data-testid="preset-top">
                  Top-Down
                </ToggleGroupItem>
                <ToggleGroupItem value="close" data-testid="preset-close">
                  Close-Up
                </ToggleGroupItem>
              </ToggleGroup>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={settings.cameraMode === "orbit" ? "default" : "outline"}
                  data-testid="mode-orbit"
                  onClick={() => update({ cameraMode: "orbit" as CameraMode })}
                >
                  Orbit
                </Button>
                <Button
                  size="sm"
                  variant={settings.cameraMode === "fly" ? "default" : "outline"}
                  data-testid="mode-fly"
                  onClick={() => update({ cameraMode: "fly" as CameraMode, autoOrbit: false })}
                >
                  Fly
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  data-testid="fly-through"
                  onClick={() =>
                    update({ flyThroughToken: settings.flyThroughToken + 1, autoOrbit: false })
                  }
                >
                  Fly-through
                </Button>
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="auto-orbit">Auto-Orbit</Label>
                <Switch
                  id="auto-orbit"
                  data-testid="auto-orbit"
                  checked={settings.autoOrbit}
                  onCheckedChange={(checked) =>
                    update({ autoOrbit: Boolean(checked), cameraMode: "orbit" })
                  }
                />
              </div>
              {settings.cameraMode === "fly" ? (
                <p className="text-xs text-muted-foreground">
                  WASD to move, drag to look. Switch back to Orbit anytime.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card className="pointer-events-auto w-[min(100%,24rem)] bg-background/85 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-sm">Splat controls</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <SliderRow
                label="Splat scale"
                testId="scale-slider"
                value={settings.splatScale}
                min={0.4}
                max={2.2}
                step={0.05}
                display={settings.splatScale.toFixed(2)}
                onChange={(splatScale) => update({ splatScale })}
              />
              <SliderRow
                label="Opacity"
                testId="opacity-slider"
                value={settings.opacity}
                min={0.15}
                max={1}
                step={0.01}
                display={settings.opacity.toFixed(2)}
                onChange={(opacity) => update({ opacity })}
              />
              <SliderRow
                label="Exposure"
                testId="exposure-slider"
                value={settings.exposure}
                min={0.4}
                max={2.2}
                step={0.05}
                display={settings.exposure.toFixed(2)}
                onChange={(exposure) => update({ exposure })}
              />
              <Separator />
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="animate">Wave / breathing</Label>
                <Switch
                  id="animate"
                  data-testid="animate-toggle"
                  checked={settings.animate}
                  onCheckedChange={(checked) => update({ animate: Boolean(checked) })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Background</Label>
                <div className="flex flex-wrap gap-1.5">
                  {BACKGROUNDS.map((theme) => (
                    <Button
                      key={theme.id}
                      size="sm"
                      variant={settings.background === theme.id ? "default" : "outline"}
                      data-testid={`bg-${theme.id}`}
                      onClick={() => update({ background: theme.id })}
                    >
                      {theme.label}
                    </Button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted-foreground" data-testid="hud-status">
                {hud.error ?? `${hud.status} · ${hud.sceneLabel}`}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {dragging ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/45 text-lg font-medium text-white">
          Drop a .splat, .ply, or .spz file
        </div>
      ) : null}
    </div>
  )
}

function SliderRow({
  label,
  testId,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string
  testId: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (value: number) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <Label>{label}</Label>
        <span className="text-muted-foreground">{display}</span>
      </div>
      <Slider
        data-testid={testId}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(next) => onChange(next[0] ?? value)}
      />
    </div>
  )
}
