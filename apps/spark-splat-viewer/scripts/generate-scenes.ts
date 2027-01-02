/**
 * Writes lightweight antimatter15-style .splat files used as bundled demo scenes.
 * Format: 32 bytes/splat = xyz f32, scale f32x3, rgba u8x4, quat u8x4.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

type Splat = {
  x: number
  y: number
  z: number
  sx: number
  sy: number
  sz: number
  r: number
  g: number
  b: number
  a: number
  qx: number
  qy: number
  qz: number
  qw: number
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const OUT_DIR = join(ROOT, "public", "scenes")

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)))
}

function encodeQuat(q: number) {
  return clampByte(q * 128 + 128)
}

function writeSplatFile(path: string, splats: Splat[]) {
  const buffer = Buffer.alloc(splats.length * 32)
  splats.forEach((splat, index) => {
    const offset = index * 32
    buffer.writeFloatLE(splat.x, offset)
    buffer.writeFloatLE(splat.y, offset + 4)
    buffer.writeFloatLE(splat.z, offset + 8)
    buffer.writeFloatLE(splat.sx, offset + 12)
    buffer.writeFloatLE(splat.sy, offset + 16)
    buffer.writeFloatLE(splat.sz, offset + 20)
    buffer[offset + 24] = clampByte(splat.r)
    buffer[offset + 25] = clampByte(splat.g)
    buffer[offset + 26] = clampByte(splat.b)
    buffer[offset + 27] = clampByte(splat.a)
    buffer[offset + 28] = encodeQuat(splat.qx)
    buffer[offset + 29] = encodeQuat(splat.qy)
    buffer[offset + 30] = encodeQuat(splat.qz)
    buffer[offset + 31] = encodeQuat(splat.qw)
  })
  writeFileSync(path, buffer)
}

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function torusScene(): Splat[] {
  const splats: Splat[] = []
  const rings = 90
  const tubes = 48
  for (let i = 0; i < rings; i++) {
    const u = (i / rings) * Math.PI * 2
    for (let j = 0; j < tubes; j++) {
      const v = (j / tubes) * Math.PI * 2
      const R = 1.15
      const r = 0.38
      const x = (R + r * Math.cos(v)) * Math.cos(u)
      const y = r * Math.sin(v)
      const z = (R + r * Math.cos(v)) * Math.sin(u)
      const hue = (i / rings + j / tubes) % 1
      splats.push({
        x,
        y,
        z,
        sx: 0.035,
        sy: 0.018,
        sz: 0.035,
        r: 80 + 175 * Math.abs(Math.sin(hue * Math.PI * 2)),
        g: 70 + 160 * Math.abs(Math.sin((hue + 0.33) * Math.PI * 2)),
        b: 90 + 165 * Math.abs(Math.sin((hue + 0.66) * Math.PI * 2)),
        a: 230,
        qx: 0,
        qy: 0,
        qz: 0,
        qw: 1,
      })
    }
  }
  for (let i = 0; i < 1800; i++) {
    const t = hash(i + 3)
    const u = hash(i + 9) * Math.PI * 2
    const radius = 0.15 + t * 1.7
    splats.push({
      x: Math.cos(u) * radius,
      y: (hash(i + 17) - 0.5) * 0.12,
      z: Math.sin(u) * radius,
      sx: 0.02,
      sy: 0.02,
      sz: 0.02,
      r: 255,
      g: 180 + hash(i) * 60,
      b: 80,
      a: 140,
      qx: 0,
      qy: 0,
      qz: 0,
      qw: 1,
    })
  }
  return splats
}

function crystalScene(): Splat[] {
  const splats: Splat[] = []
  const clusters = [
    { x: 0, y: 0.1, z: 0, h: 1.4, c: [120, 220, 255] },
    { x: 0.7, y: -0.15, z: 0.35, h: 0.95, c: [255, 140, 210] },
    { x: -0.65, y: -0.2, z: 0.4, h: 1.05, c: [170, 255, 170] },
    { x: 0.25, y: -0.25, z: -0.7, h: 0.8, c: [255, 210, 120] },
    { x: -0.35, y: -0.22, z: -0.55, h: 0.72, c: [190, 160, 255] },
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
        splats.push({
          x: cluster.x + Math.cos(a) * radius,
          y,
          z: cluster.z + Math.sin(a) * radius,
          sx: 0.04,
          sy: 0.07,
          sz: 0.025,
          r: cluster.c[0],
          g: cluster.c[1],
          b: cluster.c[2],
          a: 220,
          qx: 0.1,
          qy: 0,
          qz: 0,
          qw: 0.99,
        })
      }
    }
  })
  for (let i = 0; i < 2200; i++) {
    const a = hash(i + 1) * Math.PI * 2
    const r = hash(i + 4) * 1.6
    splats.push({
      x: Math.cos(a) * r,
      y: -0.42,
      z: Math.sin(a) * r,
      sx: 0.03,
      sy: 0.012,
      sz: 0.03,
      r: 70 + hash(i + 8) * 40,
      g: 80 + hash(i + 11) * 50,
      b: 110 + hash(i + 13) * 40,
      a: 180,
      qx: 0,
      qy: 0,
      qz: 0,
      qw: 1,
    })
  }
  return splats
}

function galaxyScene(): Splat[] {
  const splats: Splat[] = []
  for (let i = 0; i < 9000; i++) {
    const arm = i % 3
    const t = hash(i + 21)
    const radius = Math.pow(t, 0.65) * 1.85
    const spin = radius * 3.4 + arm * ((Math.PI * 2) / 3)
    const jitter = (hash(i + 5) - 0.5) * 0.18
    const x = Math.cos(spin) * radius + jitter
    const z = Math.sin(spin) * radius + (hash(i + 7) - 0.5) * 0.18
    const y = (hash(i + 15) - 0.5) * (0.08 + (1 - t) * 0.22)
    const core = 1 - t
    splats.push({
      x,
      y,
      z,
      sx: 0.012 + core * 0.016,
      sy: 0.008,
      sz: 0.012 + core * 0.016,
      r: 255 - t * 90,
      g: 90 + core * 110 + (arm === 1 ? 40 : 0),
      b: 70 + t * 170,
      a: 160 + core * 80,
      qx: 0,
      qy: 0,
      qz: 0,
      qw: 1,
    })
  }
  return splats
}

mkdirSync(OUT_DIR, { recursive: true })
writeSplatFile(join(OUT_DIR, "aurora-torus.splat"), torusScene())
writeSplatFile(join(OUT_DIR, "crystal-bloom.splat"), crystalScene())
writeSplatFile(join(OUT_DIR, "spiral-galaxy.splat"), galaxyScene())
console.log("Wrote bundled splat scenes to public/scenes")
