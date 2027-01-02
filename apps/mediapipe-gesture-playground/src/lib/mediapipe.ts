import {
  FilesetResolver,
  GestureRecognizer,
  type GestureRecognizerResult,
} from "@mediapipe/tasks-vision"
import { classifyFromLandmarks, emptyFrame, isPinching, toGestureName } from "@/lib/hands"
import type { HandFrame, Landmark } from "@/lib/types"

const WASM_PATH = "/mediapipe/wasm"
const MODEL_PATH = "/models/gesture_recognizer.task"

export type RunningMode = "IMAGE" | "VIDEO"

export type RecognizerBundle = {
  recognizer: GestureRecognizer
  delegate: "GPU" | "CPU"
  mode: RunningMode
}

let recognizerPromise: Promise<RecognizerBundle> | null = null

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas")
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"))
  } catch {
    return false
  }
}

async function createRecognizer(delegate: "GPU" | "CPU"): Promise<RecognizerBundle> {
  const vision = await FilesetResolver.forVisionTasks(WASM_PATH)
  const recognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: MODEL_PATH,
      delegate,
    },
    runningMode: "IMAGE",
    numHands: 1,
  })
  return { recognizer, delegate, mode: "IMAGE" }
}

async function createRecognizersWithFallback(): Promise<RecognizerBundle> {
  if (!hasWebGL()) {
    throw new Error(
      "WebGL is required for MediaPipe hand tracking. Enable hardware acceleration or try another browser.",
    )
  }

  try {
    return await createRecognizer("CPU")
  } catch (cpuError) {
    console.warn("CPU delegate failed, trying GPU", cpuError)
    return await createRecognizer("GPU")
  }
}

export function loadRecognizers(): Promise<RecognizerBundle> {
  if (!recognizerPromise) {
    recognizerPromise = createRecognizersWithFallback()
  }
  return recognizerPromise
}

export async function ensureRunningMode(
  bundle: RecognizerBundle,
  mode: RunningMode,
): Promise<void> {
  if (bundle.mode === mode) return
  await bundle.recognizer.setOptions({ runningMode: mode })
  bundle.mode = mode
}

export function resultToFrame(result: GestureRecognizerResult): HandFrame {
  const landmarks = (result.landmarks[0] ?? []).map((point) => ({
    x: point.x,
    y: point.y,
    z: point.z ?? 0,
  })) as Landmark[]

  if (landmarks.length < 21) {
    return emptyFrame()
  }

  const top = result.gestures[0]?.[0]
  const canned = toGestureName(top?.categoryName)
  const fallback = classifyFromLandmarks(landmarks)
  const useFallback = canned === "None" || canned === "Unknown"
  return {
    landmarks,
    gesture: useFallback ? fallback : canned,
    confidence: useFallback ? Math.max(top?.score ?? 0, 0.7) : (top?.score ?? 0),
    pinching: isPinching(landmarks),
    handedness: result.handedness[0]?.[0]?.categoryName ?? "",
  }
}
