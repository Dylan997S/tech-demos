import type { MaterialParams } from "./types"

type StudioMaterialProps = {
  params: MaterialParams
  roughness?: number
  metalness?: number
}

export function StudioMaterial({
  params,
  roughness = params.roughness,
  metalness = params.metalness,
}: StudioMaterialProps) {
  const translucent = params.transmission > 0.05
  return (
    <meshPhysicalMaterial
      color={params.color}
      roughness={roughness}
      metalness={metalness}
      clearcoat={params.clearcoat}
      clearcoatRoughness={params.clearcoatRoughness}
      transmission={params.transmission}
      thickness={params.thickness}
      ior={params.ior}
      attenuationColor={params.attenuationColor}
      attenuationDistance={params.attenuationDistance}
      transparent={translucent}
      envMapIntensity={0.8}
    />
  )
}
