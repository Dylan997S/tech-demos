import type { GestureName, HandFrame, Landmark } from "@/lib/types"

export function distance(a: Landmark, b: Landmark): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.hypot(dx, dy)
}

export function palmCenter(landmarks: Landmark[]): Landmark {
  const ids = [0, 5, 9, 13, 17]
  const sum = ids.reduce(
    (acc, id) => {
      const point = landmarks[id]
      return {
        x: acc.x + point.x,
        y: acc.y + point.y,
        z: acc.z + point.z,
      }
    },
    { x: 0, y: 0, z: 0 },
  )
  return {
    x: sum.x / ids.length,
    y: sum.y / ids.length,
    z: sum.z / ids.length,
  }
}

export function isPinching(landmarks: Landmark[]): boolean {
  if (landmarks.length < 21) return false
  const handSize = distance(landmarks[0], landmarks[9]) || 0.001
  return distance(landmarks[4], landmarks[8]) < handSize * 0.38
}

export function mirrorLandmarks(landmarks: Landmark[]): Landmark[] {
  return landmarks.map((point) => ({
    ...point,
    x: 1 - point.x,
  }))
}

function fingerExtended(landmarks: Landmark[], tip: number, pip: number): boolean {
  return distance(landmarks[tip], landmarks[0]) > distance(landmarks[pip], landmarks[0]) * 1.08
}

export function classifyFromLandmarks(landmarks: Landmark[]): GestureName {
  if (landmarks.length < 21) return "None"

  const index = fingerExtended(landmarks, 8, 6)
  const middle = fingerExtended(landmarks, 12, 10)
  const ring = fingerExtended(landmarks, 16, 14)
  const pinky = fingerExtended(landmarks, 20, 18)
  const thumb =
    distance(landmarks[4], landmarks[17]) > distance(landmarks[3], landmarks[17]) * 1.08
  const openFingers = [index, middle, ring, pinky].filter(Boolean).length

  if (openFingers === 4) return "Open_Palm"
  if (index && middle && !ring && !pinky) return "Victory"
  if (index && !middle && !ring && !pinky) return "Pointing_Up"
  if (thumb && openFingers === 0) return "Thumb_Up"
  if (!index && !middle && !ring && !pinky) return "Closed_Fist"
  return "None"
}

export function toGestureName(value: string | undefined): GestureName {
  switch (value) {
    case "Closed_Fist":
    case "Open_Palm":
    case "Pointing_Up":
    case "Thumb_Down":
    case "Thumb_Up":
    case "Victory":
    case "ILoveYou":
    case "None":
      return value
    default:
      return value ? "Unknown" : "None"
  }
}

export function emptyFrame(): HandFrame {
  return {
    landmarks: [],
    gesture: "None",
    confidence: 0,
    pinching: false,
    handedness: "",
  }
}

type FingerSpec = {
  mcp: Landmark
  lengths: [number, number, number]
  curl: number
  spread: number
}

function fingerPoints(spec: FingerSpec): Landmark[] {
  const { mcp, lengths, curl, spread } = spec
  const joints: Landmark[] = [mcp]
  let x = mcp.x
  let y = mcp.y
  let angle = -Math.PI / 2 + spread
  for (let i = 0; i < 3; i += 1) {
    angle += curl
    x += Math.cos(angle) * lengths[i]
    y += Math.sin(angle) * lengths[i]
    joints.push({ x, y, z: 0 })
  }
  return joints
}

export function simulateHand(
  nx: number,
  ny: number,
  gesture: GestureName,
  pinching: boolean,
): Landmark[] {
  const wrist: Landmark = { x: nx, y: ny + 0.12, z: 0 }
  const palm = 0.07

  const curls: Record<string, [number, number, number, number, number]> = {
    Open_Palm: [0.05, 0.04, 0.04, 0.04, 0.05],
    Closed_Fist: [0.85, 0.95, 0.95, 0.95, 0.95],
    Victory: [0.7, 0.05, 0.05, 0.9, 0.9],
    Thumb_Up: [0.05, 0.95, 0.95, 0.95, 0.95],
    Pointing_Up: [0.7, 0.04, 0.95, 0.95, 0.95],
    None: [0.2, 0.15, 0.15, 0.15, 0.2],
  }
  const curl = curls[gesture] ?? curls.None

  const thumbSpread = gesture === "Thumb_Up" ? -1.15 : gesture === "Open_Palm" ? -0.85 : -0.45
  const thumb = fingerPoints({
    mcp: { x: wrist.x - palm * 0.7, y: wrist.y - palm * 0.15, z: 0 },
    lengths: [0.045, 0.035, 0.03],
    curl: curl[0] * 0.7,
    spread: thumbSpread,
  })

  const index = fingerPoints({
    mcp: { x: wrist.x - palm * 0.45, y: wrist.y - palm, z: 0 },
    lengths: [0.05, 0.038, 0.03],
    curl: pinching ? 0.55 : curl[1],
    spread: -0.18,
  })
  const middle = fingerPoints({
    mcp: { x: wrist.x - palm * 0.12, y: wrist.y - palm * 1.08, z: 0 },
    lengths: [0.055, 0.042, 0.032],
    curl: curl[2],
    spread: -0.02,
  })
  const ring = fingerPoints({
    mcp: { x: wrist.x + palm * 0.2, y: wrist.y - palm, z: 0 },
    lengths: [0.05, 0.038, 0.03],
    curl: curl[3],
    spread: 0.14,
  })
  const pinky = fingerPoints({
    mcp: { x: wrist.x + palm * 0.48, y: wrist.y - palm * 0.82, z: 0 },
    lengths: [0.04, 0.03, 0.024],
    curl: curl[4],
    spread: 0.32,
  })

  const landmarks: Landmark[] = [
    wrist,
    thumb[0],
    thumb[1],
    thumb[2],
    thumb[3],
    index[0],
    index[1],
    index[2],
    index[3],
    middle[0],
    middle[1],
    middle[2],
    middle[3],
    ring[0],
    ring[1],
    ring[2],
    ring[3],
    pinky[0],
    pinky[1],
    pinky[2],
    pinky[3],
  ]

  if (pinching) {
    landmarks[4] = {
      x: (landmarks[4].x + landmarks[8].x) / 2,
      y: (landmarks[4].y + landmarks[8].y) / 2,
      z: 0,
    }
    landmarks[8] = { ...landmarks[4] }
  }

  return landmarks.map((point) => ({
    x: Math.min(0.98, Math.max(0.02, point.x)),
    y: Math.min(0.98, Math.max(0.02, point.y)),
    z: point.z,
  }))
}
