import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react"
import { AirDrawing } from "@/lib/drawing"
import { drawCover, drawSkeleton, fitCanvas } from "@/lib/draw"
import { emptyFrame, isPinching, mirrorLandmarks, simulateHand } from "@/lib/hands"
import {
  ensureRunningMode,
  loadRecognizers,
  resultToFrame,
  type RecognizerBundle,
} from "@/lib/mediapipe"
import { ParticleField } from "@/lib/particles"
import {
  GESTURE_LABELS,
  SAMPLE_OPTIONS,
  type GestureName,
  type HandFrame,
  type HudState,
  type InputSource,
  type PlayMode,
  type SampleId,
} from "@/lib/types"

declare global {
  interface Window {
    __GESTURE_PLAYGROUND__?: {
      ready: boolean
      gesture: string
      confidence: number
      fps: number
      landmarkCount: number
      pinching: boolean
      mode: PlayMode
      source: InputSource
      sampleId: SampleId
      status: string
      error: string | null
    }
  }
}

const INITIAL_HUD: HudState = {
  gesture: "None",
  confidence: 0,
  fps: 0,
  landmarkCount: 0,
  pinching: false,
  status: "Loading MediaPipe…",
  ready: false,
  error: null,
}

export function usePlayground() {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const playCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const [mode, setMode] = useState<PlayMode>("particles")
  const [source, setSource] = useState<InputSource>("sample")
  const [sampleId, setSampleId] = useState<SampleId>("pointing_up")
  const [showSkeleton, setShowSkeleton] = useState(true)
  const [simGesture, setSimGesture] = useState<GestureName>("Open_Palm")
  const [hud, setHud] = useState<HudState>(INITIAL_HUD)

  const modeRef = useRef(mode)
  const sourceRef = useRef(source)
  const sampleIdRef = useRef(sampleId)
  const skeletonRef = useRef(showSkeleton)
  const simGestureRef = useRef(simGesture)
  const recognizersRef = useRef<RecognizerBundle | null>(null)
  const frameRef = useRef<HandFrame>(emptyFrame())
  const particlesRef = useRef(new ParticleField())
  const drawingRef = useRef(new AirDrawing())
  const streamRef = useRef<MediaStream | null>(null)
  const pointerRef = useRef({ x: 0.5, y: 0.55, pinching: false })
  const lastVideoTimeRef = useRef(-1)
  const lastImageRecognizeRef = useRef(0)
  const fpsRef = useRef({ frames: 0, last: 0, value: 0 })
  const imageReadyRef = useRef(false)

  useEffect(() => {
    modeRef.current = mode
    sourceRef.current = source
    sampleIdRef.current = sampleId
    skeletonRef.current = showSkeleton
    simGestureRef.current = simGesture
  }, [mode, sampleId, showSkeleton, simGesture, source])

  const stopWebcam = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    const video = videoRef.current
    if (video) {
      video.srcObject = null
    }
  }, [])

  const startWebcam = useCallback(async () => {
    const video = videoRef.current
    if (!video) throw new Error("Video element missing")
    stopWebcam()
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    })
    streamRef.current = stream
    video.srcObject = stream
    video.muted = true
    video.playsInline = true
    await video.play()
  }, [stopWebcam])

  const startClip = useCallback(async () => {
    const video = videoRef.current
    if (!video) throw new Error("Video element missing")
    stopWebcam()
    video.srcObject = null
    video.src = "/samples/gesture-loop.mp4"
    video.loop = true
    video.muted = true
    video.playsInline = true
    await video.play()
  }, [stopWebcam])

  useEffect(() => {
    let cancelled = false
    loadRecognizers()
      .then((bundle) => {
        if (cancelled) {
          return
        }
        recognizersRef.current = bundle
        setHud((prev) => ({
          ...prev,
          ready: true,
          status: `MediaPipe ready (${bundle.delegate})`,
          error: null,
        }))
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error)
        setHud((prev) => ({
          ...prev,
          ready: false,
          status: "MediaPipe failed to load",
          error: message,
        }))
      })

    return () => {
      cancelled = true
      stopWebcam()
    }
  }, [stopWebcam])

  useEffect(() => {
    const image = imageRef.current
    if (!image) return
    const sample = SAMPLE_OPTIONS.find((item) => item.id === sampleId) ?? SAMPLE_OPTIONS[0]
    imageReadyRef.current = false
    image.onload = () => {
      imageReadyRef.current = true
    }
    image.src = sample.src
  }, [sampleId])

  useEffect(() => {
    const bundle = recognizersRef.current
    if (!bundle || !hud.ready) return
    void ensureRunningMode(
      bundle,
      source === "webcam" || source === "clip" ? "VIDEO" : "IMAGE",
    )
  }, [hud.ready, source])

  useEffect(() => {
    let active = true
    const run = async () => {
      try {
        if (source === "webcam") {
          await startWebcam()
        } else if (source === "clip") {
          await startClip()
        } else {
          stopWebcam()
          const video = videoRef.current
          if (video) {
            video.pause()
            video.removeAttribute("src")
            video.load()
          }
        }
        if (active) {
          setHud((prev) => ({ ...prev, error: null }))
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        if (active) {
          setHud((prev) => ({
            ...prev,
            error: message,
            status: source === "webcam" ? "Webcam unavailable — try a sample" : prev.status,
          }))
        }
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [source, startClip, startWebcam, stopWebcam])

  useEffect(() => {
    let raf = 0
    const tick = (now: number) => {
      const preview = previewCanvasRef.current
      const play = playCanvasRef.current
      const video = videoRef.current
      const image = imageRef.current
      const recognizers = recognizersRef.current

      if (preview && play) {
        const previewFit = fitCanvas(preview)
        const playFit = fitCanvas(play)
        const previewCtx = previewFit.ctx
        const playCtx = playFit.ctx

        if (previewCtx && playCtx) {
          let frame = emptyFrame()
          const currentSource = sourceRef.current
          const mirror = currentSource === "webcam"

          previewCtx.fillStyle = "#05070d"
          previewCtx.fillRect(0, 0, previewFit.width, previewFit.height)

          if (currentSource === "simulated") {
            const pointer = pointerRef.current
            const landmarks = simulateHand(
              pointer.x,
              pointer.y,
              simGestureRef.current,
              pointer.pinching,
            )
            frame = {
              landmarks,
              gesture: simGestureRef.current,
              confidence: 0.99,
              pinching: pointer.pinching || isPinching(landmarks),
              handedness: "Simulated",
            }
            previewCtx.fillStyle = "#0b1220"
            previewCtx.fillRect(0, 0, previewFit.width, previewFit.height)
            previewCtx.fillStyle = "rgba(148, 163, 184, 0.9)"
            previewCtx.font = "14px Geist, sans-serif"
            previewCtx.fillText("Simulated hand — move pointer, hold click to pinch", 16, 28)
          } else if (currentSource === "sample" && image && imageReadyRef.current) {
            drawCover(previewCtx, image, previewFit.width, previewFit.height, false)
            if (recognizers && now - lastImageRecognizeRef.current > 160) {
              lastImageRecognizeRef.current = now
              try {
                if (recognizers.mode !== "IMAGE") {
                  frame = frameRef.current
                } else {
                  frame = resultToFrame(recognizers.recognizer.recognize(image))
                }
              } catch (error) {
                console.warn(error)
                frame = frameRef.current
              }
            } else {
              frame = frameRef.current
            }
          } else if ((currentSource === "webcam" || currentSource === "clip") && video) {
            if (video.readyState >= 2) {
              drawCover(previewCtx, video, previewFit.width, previewFit.height, mirror)
              if (recognizers && video.currentTime !== lastVideoTimeRef.current) {
                lastVideoTimeRef.current = video.currentTime
                try {
                  if (recognizers.mode !== "VIDEO") {
                    frame = frameRef.current
                  } else {
                    frame = resultToFrame(recognizers.recognizer.recognizeForVideo(video, now))
                  }
                } catch (error) {
                  console.warn(error)
                }
              } else {
                frame = frameRef.current
              }
            }
          }

          if (mirror && frame.landmarks.length) {
            frame = { ...frame, landmarks: mirrorLandmarks(frame.landmarks) }
          }

          if (frame.landmarks.length >= 21) {
            frameRef.current = frame
          } else if (currentSource !== "simulated") {
            frameRef.current = frame
          }

          const live = frameRef.current
          if (skeletonRef.current) {
            drawSkeleton(previewCtx, live.landmarks, previewFit.width, previewFit.height)
          }

          particlesRef.current.resize(playFit.width, playFit.height)
          drawingRef.current.resize(playFit.width, playFit.height)

          if (modeRef.current === "particles") {
            particlesRef.current.step(live)
            particlesRef.current.draw(playCtx)
          } else {
            drawingRef.current.step(live)
            drawingRef.current.draw(playCtx, live)
          }

          if (skeletonRef.current && modeRef.current === "particles") {
            drawSkeleton(playCtx, live.landmarks, playFit.width, playFit.height)
          }

          const fps = fpsRef.current
          if (fps.last === 0) fps.last = now
          fps.frames += 1
          if (now - fps.last >= 500) {
            fps.value = (fps.frames * 1000) / (now - fps.last)
            fps.frames = 0
            fps.last = now
            const nextHud: HudState = {
              gesture: GESTURE_LABELS[live.gesture] ?? live.gesture,
              confidence: live.confidence,
              fps: fps.value,
              landmarkCount: live.landmarks.length,
              pinching: live.pinching,
              status: recognizers
                ? `Tracking · ${recognizers.delegate}`
                : "Loading MediaPipe…",
              ready: Boolean(recognizers),
              error: null,
            }
            setHud((prev) => ({ ...nextHud, error: prev.error }))
            window.__GESTURE_PLAYGROUND__ = {
              ready: Boolean(recognizers),
              gesture: nextHud.gesture,
              confidence: nextHud.confidence,
              fps: nextHud.fps,
              landmarkCount: nextHud.landmarkCount,
              pinching: nextHud.pinching,
              mode: modeRef.current,
              source: sourceRef.current,
              sampleId: sampleIdRef.current,
              status: nextHud.status,
              error: null,
            }
          }
        }
      }

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const onPreviewPointer = useCallback((event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    pointerRef.current.x = (event.clientX - rect.left) / rect.width
    pointerRef.current.y = (event.clientY - rect.top) / rect.height
  }, [])

  return {
    previewCanvasRef,
    playCanvasRef,
    videoRef,
    imageRef,
    mode,
    setMode,
    source,
    setSource,
    sampleId,
    setSampleId,
    showSkeleton,
    setShowSkeleton,
    simGesture,
    setSimGesture,
    hud,
    onPreviewPointer,
    onPreviewPointerDown: (event: PointerEvent<HTMLCanvasElement>) => {
      pointerRef.current.pinching = true
      onPreviewPointer(event)
    },
    onPreviewPointerUp: () => {
      pointerRef.current.pinching = false
    },
    clearDrawing: () => drawingRef.current.clear(),
  }
}
