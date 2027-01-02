import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePlayground } from "@/hooks/usePlayground"
import { SAMPLE_OPTIONS, type GestureName, type InputSource, type PlayMode } from "@/lib/types"

const SOURCES: { id: InputSource; label: string }[] = [
  { id: "sample", label: "Sample image" },
  { id: "clip", label: "Sample clip" },
  { id: "simulated", label: "Simulated hand" },
  { id: "webcam", label: "Webcam" },
]

const SIM_GESTURES: { id: GestureName; label: string }[] = [
  { id: "Open_Palm", label: "Open Palm" },
  { id: "Closed_Fist", label: "Closed Fist" },
  { id: "Victory", label: "Victory" },
  { id: "Thumb_Up", label: "Thumbs Up" },
  { id: "Pointing_Up", label: "Pointing Up" },
]

export default function App() {
  const playground = usePlayground()
  const confidencePct = Math.round(playground.hud.confidence * 100)

  return (
    <div className="min-h-svh bg-background text-foreground">
      <video ref={playground.videoRef} className="hidden" playsInline muted />
      <img ref={playground.imageRef} alt="" className="hidden" />

      <header className="border-b border-border px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs tracking-[0.2em] text-muted-foreground uppercase">
              Local WASM · no API keys
            </p>
            <h1 className="text-2xl font-medium tracking-tight md:text-3xl">
              MediaPipe Gesture Playground
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Track 21 hand landmarks and drive particles or air-draw with Open Palm, Closed
              Fist, Victory, Thumbs Up, and Pointing Up. Works without a webcam.
            </p>
          </div>
          <Badge variant={playground.hud.ready ? "default" : "secondary"} data-testid="ready-badge">
            {playground.hud.status}
          </Badge>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:px-6">
        <Card>
          <CardContent className="flex flex-col gap-4 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Tabs
                value={playground.mode}
                onValueChange={(value) => playground.setMode(value as PlayMode)}
              >
                <TabsList>
                  <TabsTrigger value="particles" data-testid="mode-particles">
                    Particle Field
                  </TabsTrigger>
                  <TabsTrigger value="drawing" data-testid="mode-drawing">
                    Air Drawing
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5">
                <Switch
                  id="skeleton"
                  checked={playground.showSkeleton}
                  onCheckedChange={playground.setShowSkeleton}
                  data-testid="skeleton-toggle"
                />
                <Label htmlFor="skeleton">Landmark skeleton</Label>
              </div>

              {playground.mode === "drawing" ? (
                <Button variant="outline" onClick={playground.clearDrawing} data-testid="clear-drawing">
                  Clear drawing
                </Button>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {SOURCES.map((item) => (
                <Button
                  key={item.id}
                  variant={playground.source === item.id ? "default" : "outline"}
                  onClick={() => playground.setSource(item.id)}
                  data-testid={`source-${item.id}`}
                >
                  {item.label}
                </Button>
              ))}
            </div>

            {playground.source === "sample" ? (
              <div className="flex flex-wrap gap-2">
                {SAMPLE_OPTIONS.map((item) => (
                  <Button
                    key={item.id}
                    size="sm"
                    variant={playground.sampleId === item.id ? "secondary" : "ghost"}
                    onClick={() => playground.setSampleId(item.id)}
                    data-testid={`sample-${item.id}`}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            ) : null}

            {playground.source === "simulated" ? (
              <div className="flex flex-wrap gap-2">
                {SIM_GESTURES.map((item) => (
                  <Button
                    key={item.id}
                    size="sm"
                    variant={playground.simGesture === item.id ? "secondary" : "ghost"}
                    onClick={() => playground.setSimGesture(item.id)}
                    data-testid={`sim-${item.id}`}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            ) : null}

            {playground.hud.error ? (
              <p className="text-sm text-destructive" data-testid="error-text">
                {playground.hud.error}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <CardHeader className="border-b">
              <CardTitle>Hand tracking</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <canvas
                ref={playground.previewCanvasRef}
                className="aspect-[4/3] w-full bg-black touch-none"
                data-testid="preview-canvas"
                onPointerMove={playground.onPreviewPointer}
                onPointerDown={playground.onPreviewPointerDown}
                onPointerUp={playground.onPreviewPointerUp}
                onPointerLeave={playground.onPreviewPointerUp}
              />
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="border-b">
              <CardTitle>
                {playground.mode === "particles" ? "Particle Field" : "Air Drawing"}
              </CardTitle>
            </CardHeader>
            <CardContent className="relative p-0">
              <canvas
                ref={playground.playCanvasRef}
                className="aspect-[4/3] w-full bg-black"
                data-testid="play-canvas"
              />
              <div className="pointer-events-none absolute inset-x-3 top-3 grid grid-cols-2 gap-2 md:grid-cols-4">
                <HudChip label="Gesture" value={playground.hud.gesture} testId="hud-gesture" />
                <HudChip
                  label="Confidence"
                  value={`${confidencePct}%`}
                  testId="hud-confidence"
                />
                <HudChip
                  label="FPS"
                  value={playground.hud.fps.toFixed(0)}
                  testId="hud-fps"
                />
                <HudChip
                  label="Landmarks"
                  value={String(playground.hud.landmarkCount)}
                  testId="hud-landmarks"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>How to play</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm text-muted-foreground md:grid-cols-2">
            <p>
              <span className="text-foreground">Particle Field:</span> Open Palm attracts,
              Closed Fist repels, Victory explodes, Thumbs Up orbits, Pointing Up pulls
              particles to the index fingertip.
            </p>
            <p>
              <span className="text-foreground">Air Drawing:</span> pinch thumb and index
              finger to draw. Show an Open Palm to clear the canvas. Simulated mode uses
              pointer move + hold click to pinch.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

function HudChip({
  label,
  value,
  testId,
}: {
  label: string
  value: string
  testId: string
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/55 px-3 py-2 backdrop-blur">
      <div className="text-[10px] tracking-wide text-white/60 uppercase">{label}</div>
      <div className="truncate text-sm font-medium text-white" data-testid={testId}>
        {value}
      </div>
    </div>
  )
}
