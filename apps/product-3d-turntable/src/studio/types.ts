export type ModelId = "bead" | "bracelet" | "vase"

export type MaterialPresetId = "porcelain" | "clay" | "gold" | "jade"

export type LightingPresetId = "studio" | "sunset" | "showroom"

export type StudioLook = {
  model: ModelId
  materialPreset: MaterialPresetId
  color: string
  roughness: number
  metalness: number
  lighting: LightingPresetId
  backdrop: string
  spinSpeed: number
  spinning: boolean
}

export type MaterialParams = {
  color: string
  roughness: number
  metalness: number
  clearcoat: number
  clearcoatRoughness: number
  transmission: number
  thickness: number
  ior: number
  attenuationColor: string
  attenuationDistance: number
}

export type StudioHandle = {
  getCanvas: () => HTMLCanvasElement | null
  setAngle: (radians: number) => void
  setCaptureMode: (enabled: boolean) => void
  waitForFrame: () => Promise<void>
}
