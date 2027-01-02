export type Point = {
  x: number
  y: number
  z?: number
}

export type Landmark = Point & {
  z: number
}

export type PlayMode = "particles" | "drawing"

export type InputSource = "webcam" | "sample" | "clip" | "simulated"

export type SampleId =
  | "open_palm"
  | "closed_fist"
  | "victory"
  | "thumbs_up"
  | "pointing_up"

export type GestureName =
  | "None"
  | "Closed_Fist"
  | "Open_Palm"
  | "Pointing_Up"
  | "Thumb_Down"
  | "Thumb_Up"
  | "Victory"
  | "ILoveYou"
  | "Unknown"

export type HandFrame = {
  landmarks: Landmark[]
  gesture: GestureName
  confidence: number
  pinching: boolean
  handedness: string
}

export type HudState = {
  gesture: string
  confidence: number
  fps: number
  landmarkCount: number
  pinching: boolean
  status: string
  ready: boolean
  error: string | null
}

export const SAMPLE_OPTIONS: { id: SampleId; label: string; src: string }[] = [
  { id: "open_palm", label: "Open Palm", src: "/samples/open_palm.jpg" },
  { id: "closed_fist", label: "Closed Fist", src: "/samples/closed_fist.jpg" },
  { id: "victory", label: "Victory", src: "/samples/victory.jpg" },
  { id: "thumbs_up", label: "Thumbs Up", src: "/samples/thumbs_up.jpg" },
  { id: "pointing_up", label: "Pointing Up", src: "/samples/pointing_up.jpg" },
]

export const GESTURE_LABELS: Record<string, string> = {
  None: "None",
  Closed_Fist: "Closed Fist",
  Open_Palm: "Open Palm",
  Pointing_Up: "Pointing Up",
  Thumb_Down: "Thumbs Down",
  Thumb_Up: "Thumbs Up",
  Victory: "Victory",
  ILoveYou: "I Love You",
  Unknown: "Unknown",
}

export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [5, 9],
  [9, 13],
  [13, 17],
]
