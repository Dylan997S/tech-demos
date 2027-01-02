import { useMemo } from "react"
import type { MaterialParams, ModelId } from "./types"
import { createBeadGeometry, createCordGeometry, createVaseGeometry } from "./geometry"
import { StudioMaterial } from "./materials"

type ModelProps = {
  model: ModelId
  params: MaterialParams
}

function CeramicBead({ params }: { params: MaterialParams }) {
  const geometry = useMemo(() => createBeadGeometry(1.18), [])
  return (
    <mesh geometry={geometry} castShadow receiveShadow position={[0, 0.08, 0]}>
      <StudioMaterial params={params} />
    </mesh>
  )
}

function BeadedBracelet({ params }: { params: MaterialParams }) {
  const beadGeometry = useMemo(() => createBeadGeometry(0.34), [])
  const cordGeometry = useMemo(() => createCordGeometry(0.78), [])
  const beads = useMemo(() => {
    const count = 16
    const radius = 0.78
    return Array.from({ length: count }, (_, index) => {
      const theta = (index / count) * Math.PI * 2
      return {
        index,
        position: [Math.cos(theta) * radius, 0.02, Math.sin(theta) * radius] as [
          number,
          number,
          number,
        ],
        rotation: [Math.PI / 2, 0, -theta] as [number, number, number],
        glossy: index % 2 === 0,
      }
    })
  }, [])

  return (
    <group>
      <mesh geometry={cordGeometry} castShadow receiveShadow position={[0, 0.02, 0]}>
        <meshStandardMaterial color="#6b5344" roughness={0.72} metalness={0.04} />
      </mesh>
      {beads.map((bead) => (
        <mesh
          key={bead.index}
          geometry={beadGeometry}
          castShadow
          receiveShadow
          position={bead.position}
          rotation={bead.rotation}
        >
          <StudioMaterial
            params={params}
            roughness={bead.glossy ? params.roughness : Math.min(1, params.roughness + 0.48)}
            metalness={bead.glossy ? params.metalness : params.metalness * 0.35}
          />
        </mesh>
      ))}
    </group>
  )
}

function CeramicVase({ params }: { params: MaterialParams }) {
  const geometry = useMemo(() => createVaseGeometry(), [])
  return (
    <mesh
      geometry={geometry}
      castShadow
      receiveShadow
      position={[0, 0.32, 0]}
      scale={0.78}
    >
      <StudioMaterial params={params} />
    </mesh>
  )
}

export function ProductModel({ model, params }: ModelProps) {
  if (model === "bracelet") return <BeadedBracelet params={params} />
  if (model === "vase") return <CeramicVase params={params} />
  return <CeramicBead params={params} />
}
