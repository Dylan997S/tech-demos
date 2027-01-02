import { SparkControls, SparkRenderer, SplatFileType, SplatMesh } from "@sparkjsdev/spark"
import { useEffect, useRef } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { createProceduralMesh } from "./scenes"
import {
  BACKGROUND_COLORS,
  SCENE_OPTIONS,
  type CameraPreset,
  type ViewerHud,
  type ViewerSettings,
} from "./types"
import { createWaveModifier, createWaveUniforms } from "./wave"

type SparkViewerProps = {
  settings: ViewerSettings
  customFile: File | null
  onHud: (hud: ViewerHud) => void
}

type ViewerApi = {
  getState: () => ViewerHud & { sceneId: string }
}

declare global {
  interface Window {
    __sparkViewer?: ViewerApi
  }
}

const PRESETS: Record<CameraPreset, { position: THREE.Vector3; target: THREE.Vector3 }> = {
  hero: {
    position: new THREE.Vector3(2.35, 1.15, 2.55),
    target: new THREE.Vector3(0, 0.12, 0),
  },
  top: {
    position: new THREE.Vector3(0.02, 3.5, 0.02),
    target: new THREE.Vector3(0, 0, 0),
  },
  close: {
    position: new THREE.Vector3(0.72, 0.38, 0.9),
    target: new THREE.Vector3(0, 0.18, 0),
  },
}

const FLY_PATH = [
  new THREE.Vector3(2.6, 0.9, 2.2),
  new THREE.Vector3(0.2, 1.6, 2.8),
  new THREE.Vector3(-2.4, 0.7, 1.1),
  new THREE.Vector3(-1.4, 0.35, -2.2),
  new THREE.Vector3(1.6, 0.55, -2.0),
  new THREE.Vector3(2.2, 1.3, 0.4),
  new THREE.Vector3(2.35, 1.15, 2.55),
]

function fileTypeFromName(name: string): SplatFileType | undefined {
  const lower = name.toLowerCase()
  if (lower.endsWith(".ply")) return SplatFileType.PLY
  if (lower.endsWith(".spz")) return SplatFileType.SPZ
  if (lower.endsWith(".splat")) return SplatFileType.SPLAT
  return undefined
}

function lerpPath(points: THREE.Vector3[], t: number, out: THREE.Vector3) {
  const scaled = t * (points.length - 1)
  const index = Math.min(points.length - 2, Math.floor(scaled))
  const local = scaled - index
  const smooth = local * local * (3 - 2 * local)
  return out.copy(points[index]).lerp(points[index + 1], smooth)
}

export function SparkViewer({ settings, customFile, onHud }: SparkViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settingsRef = useRef(settings)
  const customFileRef = useRef(customFile)
  const onHudRef = useRef(onHud)
  const loadTokenRef = useRef(0)

  useEffect(() => {
    settingsRef.current = settings
    customFileRef.current = customFile
    onHudRef.current = onHud
  }, [settings, customFile, onHud])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(55, 1, 0.01, 100)
    camera.position.copy(PRESETS.hero.position)

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    })
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    const gl = renderer.getContext()
    const webgl2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext

    const spark = new SparkRenderer({ renderer })
    scene.add(spark)

    const orbit = new OrbitControls(camera, canvas)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.08
    orbit.target.copy(PRESETS.hero.target)
    orbit.minDistance = 0.25
    orbit.maxDistance = 12

    const flyControls = new SparkControls({ canvas })
    flyControls.fpsMovement.moveSpeed = 1.6

    const wave = createWaveUniforms()
    const waveModifier = createWaveModifier(wave)

    let mesh: SplatMesh | null = null
    let disposed = false
    let frames = 0
    let fps = 0
    let lastFpsTime = performance.now()
    let lastHudTime = 0
    let flyStart = 0
    let lastFlyToken = settingsRef.current.flyThroughToken
    let lastPreset = settingsRef.current.cameraPreset
    let lastSceneKey = ""
    const flyPos = new THREE.Vector3()
    const hud: ViewerHud = {
      splatCount: 0,
      fps: 0,
      ready: false,
      webgl2,
      status: "Starting renderer",
      error: webgl2 ? null : "WebGL2 is required",
      sceneLabel: "Aurora Torus",
    }

    const publishHud = (force = false) => {
      const now = performance.now()
      if (!force && now - lastHudTime < 200) return
      lastHudTime = now
      onHudRef.current({ ...hud, fps, splatCount: mesh?.numSplats ?? 0 })
    }

    window.__sparkViewer = {
      getState: () => ({
        ...hud,
        fps,
        splatCount: mesh?.numSplats ?? 0,
        sceneId: settingsRef.current.sceneId,
      }),
    }

    const resize = () => {
      const width = canvas.clientWidth || canvas.parentElement?.clientWidth || window.innerWidth
      const height = canvas.clientHeight || canvas.parentElement?.clientHeight || window.innerHeight
      camera.aspect = width / Math.max(height, 1)
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }

    const applyPreset = (preset: CameraPreset) => {
      const next = PRESETS[preset]
      camera.position.copy(next.position)
      orbit.target.copy(next.target)
      camera.lookAt(next.target)
      orbit.update()
    }

    const attachMesh = async (next: SplatMesh, label: string) => {
      next.objectModifier = waveModifier
      next.updateGenerator()
      scene.add(next)
      try {
        await next.initialized
      } catch (error) {
        scene.remove(next)
        next.dispose()
        throw error
      }
      if (disposed) {
        scene.remove(next)
        next.dispose()
        return
      }
      if (mesh) {
        scene.remove(mesh)
        mesh.dispose()
      }
      mesh = next
      hud.ready = true
      hud.error = null
      hud.status = "Ready"
      hud.sceneLabel = label
      hud.splatCount = next.numSplats
      applyPreset(settingsRef.current.cameraPreset)
      publishHud(true)
    }

    const loadScene = async () => {
      const token = ++loadTokenRef.current
      const current = settingsRef.current
      const file = customFileRef.current
      hud.ready = false
      hud.status = "Loading scene"
      hud.error = null
      publishHud(true)

      try {
        if (file) {
          const bytes = new Uint8Array(await file.arrayBuffer())
          if (token !== loadTokenRef.current || disposed) return
          const next = new SplatMesh({
            fileBytes: bytes,
            fileName: file.name,
            fileType: fileTypeFromName(file.name),
          })
          await attachMesh(next, file.name)
          return
        }

        const bundled = SCENE_OPTIONS.find((sceneOption) => sceneOption.id === current.sceneId)
        if (bundled?.url) {
          try {
            const next = new SplatMesh({
              url: bundled.url,
              fileName: bundled.url.split("/").pop(),
              fileType: SplatFileType.SPLAT,
            })
            await attachMesh(next, bundled.label)
            return
          } catch {
            const fallback = createProceduralMesh(current.sceneId)
            await attachMesh(fallback, bundled.label)
            return
          }
        }

        const procedural = createProceduralMesh(current.sceneId)
        await attachMesh(procedural, "Procedural scene")
      } catch (error) {
        if (token !== loadTokenRef.current || disposed) return
        hud.ready = false
        hud.status = "Failed to load scene"
        hud.error = error instanceof Error ? error.message : "Unknown load error"
        publishHud(true)
      }
    }

    const sceneKey = () =>
      `${settingsRef.current.sceneId}:${customFileRef.current?.name ?? ""}:${customFileRef.current?.size ?? 0}`

    resize()
    applyPreset(settingsRef.current.cameraPreset)
    void loadScene()
    lastSceneKey = sceneKey()

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    renderer.setAnimationLoop((time) => {
      if (disposed) return
      const current = settingsRef.current
      const key = sceneKey()
      if (key !== lastSceneKey) {
        lastSceneKey = key
        void loadScene()
      }

      const background = BACKGROUND_COLORS[current.background]
      scene.background = new THREE.Color(background)
      renderer.setClearColor(background, 1)
      renderer.toneMappingExposure = current.exposure

      if (mesh) {
        mesh.opacity = current.opacity
        const breath = current.animate ? 1 + Math.sin(time * 0.0016) * 0.035 : 1
        mesh.scale.setScalar(current.splatScale * breath)
        wave.time.value = time * 0.001
        wave.amplitude.value = current.animate ? 0.045 : 0
      }

      if (current.cameraPreset !== lastPreset) {
        lastPreset = current.cameraPreset
        applyPreset(current.cameraPreset)
      }

      if (current.flyThroughToken !== lastFlyToken) {
        lastFlyToken = current.flyThroughToken
        flyStart = time
      }

      const flying = flyStart > 0 && time - flyStart < 8000
      if (flying) {
        const t = (time - flyStart) / 8000
        lerpPath(FLY_PATH, t, flyPos)
        camera.position.copy(flyPos)
        camera.lookAt(0, 0.1, 0)
        orbit.enabled = false
      } else {
        if (flyStart > 0 && time - flyStart >= 8000) {
          flyStart = 0
          applyPreset(current.cameraPreset)
        }
        if (current.cameraMode === "fly") {
          orbit.enabled = false
          flyControls.update(camera)
        } else {
          orbit.enabled = true
          orbit.autoRotate = current.autoOrbit
          orbit.autoRotateSpeed = 1.4
          orbit.update()
        }
      }

      renderer.render(scene, camera)

      frames += 1
      const now = performance.now()
      if (now - lastFpsTime >= 500) {
        fps = Math.round((frames * 1000) / (now - lastFpsTime))
        frames = 0
        lastFpsTime = now
        hud.fps = fps
        hud.splatCount = mesh?.numSplats ?? 0
      }
      publishHud()
    })

    publishHud(true)

    return () => {
      disposed = true
      renderer.setAnimationLoop(null)
      observer.disconnect()
      orbit.dispose()
      if (mesh) {
        scene.remove(mesh)
        mesh.dispose()
      }
      spark.dispose()
      renderer.dispose()
      delete window.__sparkViewer
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      data-testid="spark-canvas"
      className="absolute inset-0 h-full w-full touch-none"
    />
  )
}
