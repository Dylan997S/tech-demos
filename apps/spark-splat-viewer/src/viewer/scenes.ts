import { PackedSplats, SplatMesh } from "@sparkjsdev/spark"
import * as THREE from "three"

const center = new THREE.Vector3()
const scales = new THREE.Vector3()
const quaternion = new THREE.Quaternion()
const color = new THREE.Color()

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function push(
  splats: PackedSplats,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  opacity: number,
  r: number,
  g: number,
  b: number,
) {
  center.set(x, y, z)
  scales.set(sx, sy, sz)
  color.setRGB(r, g, b)
  splats.pushSplat(center, scales, quaternion, opacity, color)
}

export function constructAuroraTorus(splats: PackedSplats) {
  quaternion.identity()
  const rings = 90
  const tubes = 48
  for (let i = 0; i < rings; i++) {
    const u = (i / rings) * Math.PI * 2
    for (let j = 0; j < tubes; j++) {
      const v = (j / tubes) * Math.PI * 2
      const R = 1.15
      const r = 0.38
      const hue = (i / rings + j / tubes) % 1
      push(
        splats,
        (R + r * Math.cos(v)) * Math.cos(u),
        r * Math.sin(v),
        (R + r * Math.cos(v)) * Math.sin(u),
        0.035,
        0.018,
        0.035,
        0.9,
        0.31 + 0.69 * Math.abs(Math.sin(hue * Math.PI * 2)),
        0.27 + 0.63 * Math.abs(Math.sin((hue + 0.33) * Math.PI * 2)),
        0.35 + 0.65 * Math.abs(Math.sin((hue + 0.66) * Math.PI * 2)),
      )
    }
  }
  for (let i = 0; i < 1800; i++) {
    const t = hash(i + 3)
    const u = hash(i + 9) * Math.PI * 2
    const radius = 0.15 + t * 1.7
    push(
      splats,
      Math.cos(u) * radius,
      (hash(i + 17) - 0.5) * 0.12,
      Math.sin(u) * radius,
      0.02,
      0.02,
      0.02,
      0.55,
      1,
      0.7 + hash(i) * 0.25,
      0.32,
    )
  }
}

export function constructCrystalBloom(splats: PackedSplats) {
  quaternion.identity()
  const clusters = [
    { x: 0, y: 0.1, z: 0, h: 1.4, c: [0.47, 0.86, 1] },
    { x: 0.7, y: -0.15, z: 0.35, h: 0.95, c: [1, 0.55, 0.82] },
    { x: -0.65, y: -0.2, z: 0.4, h: 1.05, c: [0.67, 1, 0.67] },
    { x: 0.25, y: -0.25, z: -0.7, h: 0.8, c: [1, 0.82, 0.47] },
    { x: -0.35, y: -0.22, z: -0.55, h: 0.72, c: [0.75, 0.63, 1] },
  ]
  clusters.forEach((cluster, clusterIndex) => {
    const layers = 28
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1)
      const y = cluster.y + t * cluster.h
      const radius = 0.22 * (1 - t) + 0.02
      const count = 18
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + clusterIndex
        push(
          splats,
          cluster.x + Math.cos(a) * radius,
          y,
          cluster.z + Math.sin(a) * radius,
          0.04,
          0.07,
          0.025,
          0.86,
          cluster.c[0],
          cluster.c[1],
          cluster.c[2],
        )
      }
    }
  })
  for (let i = 0; i < 2200; i++) {
    const a = hash(i + 1) * Math.PI * 2
    const r = hash(i + 4) * 1.6
    push(
      splats,
      Math.cos(a) * r,
      -0.42,
      Math.sin(a) * r,
      0.03,
      0.012,
      0.03,
      0.7,
      0.27 + hash(i + 8) * 0.16,
      0.31 + hash(i + 11) * 0.2,
      0.43 + hash(i + 13) * 0.16,
    )
  }
}

export function constructSpiralGalaxy(splats: PackedSplats) {
  quaternion.identity()
  for (let i = 0; i < 9000; i++) {
    const arm = i % 3
    const t = hash(i + 21)
    const radius = Math.pow(t, 0.65) * 1.85
    const spin = radius * 3.4 + arm * ((Math.PI * 2) / 3)
    const jitter = (hash(i + 5) - 0.5) * 0.18
    const core = 1 - t
    push(
      splats,
      Math.cos(spin) * radius + jitter,
      (hash(i + 15) - 0.5) * (0.08 + (1 - t) * 0.22),
      Math.sin(spin) * radius + (hash(i + 7) - 0.5) * 0.18,
      0.012 + core * 0.016,
      0.008,
      0.012 + core * 0.016,
      0.62 + core * 0.32,
      1 - t * 0.35,
      0.35 + core * 0.43 + (arm === 1 ? 0.16 : 0),
      0.27 + t * 0.67,
    )
  }
}

export function createProceduralMesh(sceneId: string) {
  const constructors: Record<string, (splats: PackedSplats) => void> = {
    "aurora-torus": constructAuroraTorus,
    "crystal-bloom": constructCrystalBloom,
    "spiral-galaxy": constructSpiralGalaxy,
  }
  const construct = constructors[sceneId] ?? constructAuroraTorus
  return new SplatMesh({
    constructSplats: construct,
  })
}
