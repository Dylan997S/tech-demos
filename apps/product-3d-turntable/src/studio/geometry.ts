import {
  BufferGeometry,
  CatmullRomCurve3,
  LatheGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three"

function applyRibs(
  geometry: BufferGeometry,
  ribs: number,
  amount: number,
  holeRadius: number,
) {
  const position = geometry.getAttribute("position")
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const radius = Math.hypot(x, z)
    if (radius <= holeRadius + 0.01) continue
    const theta = Math.atan2(z, x)
    const rib = 1 + amount * Math.cos(theta * ribs)
    const facet = 1 + amount * 0.28 * Math.cos(theta * ribs * 2)
    const scale = rib * facet
    position.setX(i, x * scale)
    position.setZ(i, z * scale)
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
}

export function createBeadGeometry(scale = 1) {
  const profile = [
    new Vector2(0.17, -0.4),
    new Vector2(0.34, -0.36),
    new Vector2(0.48, -0.22),
    new Vector2(0.55, -0.06),
    new Vector2(0.55, 0.06),
    new Vector2(0.48, 0.22),
    new Vector2(0.34, 0.36),
    new Vector2(0.17, 0.4),
    new Vector2(0.145, 0.4),
    new Vector2(0.145, -0.4),
    new Vector2(0.17, -0.4),
  ].map((point) => point.multiplyScalar(scale))

  const geometry = new LatheGeometry(profile, 64)
  applyRibs(geometry, 12, 0.055, 0.15 * scale)
  geometry.computeVertexNormals()
  return geometry
}

export function createVaseGeometry() {
  const outer = [
    [0.0, -0.92],
    [0.24, -0.92],
    [0.3, -0.86],
    [0.27, -0.72],
    [0.46, -0.38],
    [0.58, -0.02],
    [0.5, 0.32],
    [0.32, 0.58],
    [0.28, 0.74],
    [0.33, 0.86],
    [0.3, 0.92],
  ]
  const inner = [
    [0.26, 0.9],
    [0.24, 0.74],
    [0.29, 0.56],
    [0.44, 0.28],
    [0.5, -0.02],
    [0.4, -0.34],
    [0.22, -0.66],
    [0.18, -0.8],
    [0.0, -0.82],
  ]
  const points = [...outer, ...inner].map(
    ([x, y]) => new Vector2(x, y),
  )
  const geometry = new LatheGeometry(points, 80)
  geometry.computeVertexNormals()
  return geometry
}

export function createCordGeometry(radius: number) {
  const curve = new CatmullRomCurve3(
    Array.from({ length: 48 }, (_, index) => {
      const theta = (index / 48) * Math.PI * 2
      return new Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius)
    }),
    true,
  )
  return new TubeGeometry(curve, 96, 0.028, 10, true)
}
