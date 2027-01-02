import { useCallback, useMemo, useState } from "react"
import { Pause, Play, ArrowCounterClockwise, Cube } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LabCanvas } from "@/lab/LabCanvas"
import { DEFAULT_PARAMS, SCENE_COPY, type LabParams, type SceneId } from "@/lab/types"

function sliderValue(value: number | readonly number[]) {
  return Array.isArray(value) ? value[0] : value
}

export default function App() {
  const [sceneId, setSceneId] = useState<SceneId>("jelly")
  const [params, setParams] = useState<LabParams>(DEFAULT_PARAMS)
  const [paused, setPaused] = useState(false)
  const [fps, setFps] = useState(0)
  const [resetNonce, setResetNonce] = useState(0)
  const [spawnNonce, setSpawnNonce] = useState(0)

  const onFps = useCallback((next: number) => setFps(next), [])
  const copy = SCENE_COPY[sceneId]

  const sliders = useMemo(
    () =>
      [
        { key: "gravity", label: "Gravity", min: 0, max: 20, step: 0.1 },
        { key: "stiffness", label: "Stiffness / Elasticity", min: 0.08, max: 1, step: 0.01 },
        { key: "damping", label: "Damping", min: 0, max: 1, step: 0.01 },
        { key: "wind", label: "Wind", min: 0, max: 16, step: 0.1 },
      ] as const,
    [],
  )

  return (
    <div className="flex h-svh flex-col bg-background text-foreground md:flex-row">
      <main className="relative min-h-[52svh] flex-1">
        <LabCanvas
          sceneId={sceneId}
          params={params}
          paused={paused}
          resetNonce={resetNonce}
          spawnNonce={spawnNonce}
          onFps={onFps}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <div className="rounded-none border border-white/10 bg-black/45 px-3 py-2 backdrop-blur-sm">
            <p className="text-[11px] tracking-[0.18em] text-white/55 uppercase">Soft-Body Physics Lab</p>
            <h1 className="text-sm text-white">{copy.title}</h1>
            <p className="mt-1 max-w-sm text-[11px] text-white/65">{copy.blurb}</p>
          </div>
          <Badge data-testid="fps-counter" variant="secondary" className="bg-black/50 text-white">
            {fps} FPS
          </Badge>
        </div>
        <p className="pointer-events-none absolute inset-x-0 bottom-3 px-3 text-center text-[11px] text-white/60">
          Left-drag a soft body to poke or pull · Click empty space to launch a ball · Right-drag to orbit
        </p>
      </main>

      <aside className="flex w-full shrink-0 flex-col gap-4 border-t border-border p-4 md:w-80 md:border-t-0 md:border-l">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Scene</p>
          <Tabs
            value={sceneId}
            onValueChange={(value) => setSceneId(value as SceneId)}
            className="mt-2"
          >
            <TabsList className="grid h-auto w-full grid-cols-3">
              <TabsTrigger value="jelly" data-testid="scene-jelly">
                Jelly
              </TabsTrigger>
              <TabsTrigger value="cloth" data-testid="scene-cloth">
                Cloth
              </TabsTrigger>
              <TabsTrigger value="rope" data-testid="scene-rope">
                Rope
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <Separator />

        <div className="flex flex-col gap-4">
          {sliders.map((slider) => (
            <div key={slider.key} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor={`slider-${slider.key}`}>{slider.label}</Label>
                <span className="text-[11px] text-muted-foreground" data-testid={`value-${slider.key}`}>
                  {params[slider.key].toFixed(slider.step < 0.1 ? 2 : 1)}
                </span>
              </div>
              <Slider
                id={`slider-${slider.key}`}
                data-testid={`slider-${slider.key}`}
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={[params[slider.key]]}
                onValueChange={(value) =>
                  setParams((current) => ({
                    ...current,
                    [slider.key]: sliderValue(value),
                  }))
                }
              />
            </div>
          ))}
        </div>

        <Separator />

        <div className="grid grid-cols-2 gap-2">
          <Button data-testid="spawn-jelly" onClick={() => setSpawnNonce((n) => n + 1)}>
            <Cube data-icon="inline-start" />
            Spawn Jelly
          </Button>
          <Button
            data-testid="reset-scene"
            variant="outline"
            onClick={() => setResetNonce((n) => n + 1)}
          >
            <ArrowCounterClockwise data-icon="inline-start" />
            Reset Scene
          </Button>
          <Button
            data-testid="pause-sim"
            variant="secondary"
            className="col-span-2"
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <Play data-icon="inline-start" /> : <Pause data-icon="inline-start" />}
            {paused ? "Resume" : "Pause"}
          </Button>
        </div>

        <p className="mt-auto text-[11px] leading-relaxed text-muted-foreground">
          Bullet soft bodies run in Ammo.js WASM. Three.js draws the deforming meshes. No backend, no
          API keys.
        </p>
      </aside>
    </div>
  )
}
