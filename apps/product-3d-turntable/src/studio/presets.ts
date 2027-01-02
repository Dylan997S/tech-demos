import type {
  LightingPresetId,
  MaterialParams,
  MaterialPresetId,
  ModelId,
  StudioLook,
} from "./types"

export const MODELS: { id: ModelId; label: string; hint: string }[] = [
  { id: "bead", label: "Ceramic Bead", hint: "Ribbed glaze, bored center" },
  { id: "bracelet", label: "Beaded Bracelet", hint: "Gloss and matte ring" },
  { id: "vase", label: "Ceramic Vase", hint: "Lathe-turned studio vessel" },
]

export const MATERIAL_PRESETS: Record<
  MaterialPresetId,
  { label: string; params: MaterialParams }
> = {
  porcelain: {
    label: "Porcelain Glaze",
    params: {
      color: "#f4efe6",
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      transmission: 0,
      thickness: 0.4,
      ior: 1.5,
      attenuationColor: "#f4efe6",
      attenuationDistance: 1.2,
    },
  },
  clay: {
    label: "Matte Clay",
    params: {
      color: "#c46a45",
      roughness: 0.86,
      metalness: 0,
      clearcoat: 0,
      clearcoatRoughness: 1,
      transmission: 0,
      thickness: 0.2,
      ior: 1.4,
      attenuationColor: "#c46a45",
      attenuationDistance: 1,
    },
  },
  gold: {
    label: "Metallic Gold",
    params: {
      color: "#d4af37",
      roughness: 0.22,
      metalness: 1,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
      transmission: 0,
      thickness: 0.2,
      ior: 1.5,
      attenuationColor: "#d4af37",
      attenuationDistance: 1,
    },
  },
  jade: {
    label: "Translucent Jade",
    params: {
      color: "#7dbe9a",
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.7,
      clearcoatRoughness: 0.12,
      transmission: 0.72,
      thickness: 0.85,
      ior: 1.52,
      attenuationColor: "#3f8f68",
      attenuationDistance: 0.55,
    },
  },
}

export const LIGHTING_PRESETS: Record<
  LightingPresetId,
  {
    label: string
    ambient: number
    key: { color: string; intensity: number; position: [number, number, number] }
    fill: { color: string; intensity: number; position: [number, number, number] }
    rim: { color: string; intensity: number; position: [number, number, number] }
    shadowOpacity: number
  }
> = {
  studio: {
    label: "Studio Soft",
    ambient: 0.42,
    key: { color: "#fff7ee", intensity: 1.35, position: [3.2, 4.4, 2.6] },
    fill: { color: "#d9e4f2", intensity: 0.55, position: [-3.4, 1.8, 1.4] },
    rim: { color: "#ffffff", intensity: 0.7, position: [-1.2, 2.8, -3.6] },
    shadowOpacity: 0.38,
  },
  sunset: {
    label: "Warm Sunset",
    ambient: 0.22,
    key: { color: "#ffb070", intensity: 1.55, position: [4.2, 2.4, 1.8] },
    fill: { color: "#ff7a4d", intensity: 0.42, position: [-2.6, 1.2, 2.2] },
    rim: { color: "#ffd7a8", intensity: 0.85, position: [-0.6, 3.2, -3.2] },
    shadowOpacity: 0.46,
  },
  showroom: {
    label: "Crisp Showroom",
    ambient: 0.5,
    key: { color: "#f4f8ff", intensity: 1.85, position: [2.4, 5.2, 2.2] },
    fill: { color: "#e8eef8", intensity: 0.72, position: [-3.8, 2.4, 0.6] },
    rim: { color: "#ffffff", intensity: 1.05, position: [0.4, 2.2, -4.2] },
    shadowOpacity: 0.28,
  },
}

export const DEFAULT_LOOK: StudioLook = {
  model: "bead",
  materialPreset: "porcelain",
  color: MATERIAL_PRESETS.porcelain.params.color,
  roughness: MATERIAL_PRESETS.porcelain.params.roughness,
  metalness: MATERIAL_PRESETS.porcelain.params.metalness,
  lighting: "studio",
  backdrop: "#d9d3c9",
  spinSpeed: 0.55,
  spinning: true,
}

export function lookFromMaterialPreset(
  look: StudioLook,
  preset: MaterialPresetId,
): StudioLook {
  const params = MATERIAL_PRESETS[preset].params
  return {
    ...look,
    materialPreset: preset,
    color: params.color,
    roughness: params.roughness,
    metalness: params.metalness,
  }
}

export function materialFromLook(look: StudioLook): MaterialParams {
  const base = MATERIAL_PRESETS[look.materialPreset].params
  return {
    ...base,
    color: look.color,
    roughness: look.roughness,
    metalness: look.metalness,
  }
}
