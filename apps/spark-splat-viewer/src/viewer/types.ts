export type SceneId = "aurora-torus" | "crystal-bloom" | "spiral-galaxy" | "custom"

export type CameraPreset = "hero" | "top" | "close"

export type BackgroundTheme = "void" | "dusk" | "studio" | "paper"

export type CameraMode = "orbit" | "fly"

export type ViewerSettings = {
  sceneId: SceneId
  splatScale: number
  opacity: number
  exposure: number
  animate: boolean
  background: BackgroundTheme
  autoOrbit: boolean
  cameraMode: CameraMode
  cameraPreset: CameraPreset
  flyThroughToken: number
}

export type ViewerHud = {
  splatCount: number
  fps: number
  ready: boolean
  webgl2: boolean
  status: string
  error: string | null
  sceneLabel: string
}

export const DEFAULT_SETTINGS: ViewerSettings = {
  sceneId: "aurora-torus",
  splatScale: 1,
  opacity: 1,
  exposure: 1,
  animate: true,
  background: "void",
  autoOrbit: false,
  cameraMode: "orbit",
  cameraPreset: "hero",
  flyThroughToken: 0,
}

export const SCENE_OPTIONS: { id: SceneId; label: string; url?: string }[] = [
  { id: "aurora-torus", label: "Aurora Torus", url: "/scenes/aurora-torus.splat" },
  { id: "crystal-bloom", label: "Crystal Bloom", url: "/scenes/crystal-bloom.splat" },
  { id: "spiral-galaxy", label: "Spiral Galaxy", url: "/scenes/spiral-galaxy.splat" },
]

export const BACKGROUND_COLORS: Record<BackgroundTheme, number> = {
  void: 0x07080c,
  dusk: 0x1a1224,
  studio: 0x1c2430,
  paper: 0xe8e4d9,
}
