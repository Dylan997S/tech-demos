import { ContactShadows, OrbitControls } from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type MutableRefObject,
} from "react"
import type { Group } from "three"
import { LIGHTING_PRESETS, materialFromLook } from "./presets"
import { ProductModel } from "./models"
import type { StudioHandle, StudioLook } from "./types"

type StudioSceneProps = {
  look: StudioLook
  captureMode: boolean
}

type TurntableProps = {
  look: StudioLook
  captureMode: boolean
  angleRef: MutableRefObject<number>
}

function FrameWaiter({
  waiterRef,
}: {
  waiterRef: MutableRefObject<(() => void) | null>
}) {
  useFrame(() => {
    if (waiterRef.current) {
      const resolve = waiterRef.current
      waiterRef.current = null
      resolve()
    }
  })
  return null
}

function Turntable({ look, captureMode, angleRef }: TurntableProps) {
  const group = useRef<Group>(null)
  const params = materialFromLook(look)

  useFrame((_, delta) => {
    if (!group.current) return
    if (!captureMode && look.spinning) {
      angleRef.current += delta * look.spinSpeed
    }
    group.current.rotation.y = angleRef.current
  })

  return (
    <group ref={group}>
      <ProductModel model={look.model} params={params} />
    </group>
  )
}

function Lights({ look }: { look: StudioLook }) {
  const preset = LIGHTING_PRESETS[look.lighting]
  return (
    <>
      <ambientLight intensity={preset.ambient} />
      <directionalLight
        castShadow
        color={preset.key.color}
        intensity={preset.key.intensity}
        position={preset.key.position}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight
        color={preset.fill.color}
        intensity={preset.fill.intensity}
        position={preset.fill.position}
      />
      <directionalLight
        color={preset.rim.color}
        intensity={preset.rim.intensity}
        position={preset.rim.position}
      />
    </>
  )
}

function SceneContent({
  look,
  captureMode,
  angleRef,
  waiterRef,
}: StudioSceneProps & {
  angleRef: MutableRefObject<number>
  waiterRef: MutableRefObject<(() => void) | null>
}) {
  const shadows = LIGHTING_PRESETS[look.lighting]
  return (
    <>
      <color attach="background" args={[look.backdrop]} />
      <Lights look={look} />
      <Turntable look={look} captureMode={captureMode} angleRef={angleRef} />
      <ContactShadows
        position={[0, -0.4, 0]}
        opacity={shadows.shadowOpacity}
        scale={28}
        blur={2.8}
        far={4.2}
      />
      <OrbitControls
        enablePan={false}
        target={[0, 0.18, 0]}
        minDistance={2.4}
        maxDistance={7.2}
        minPolarAngle={0.28}
        maxPolarAngle={1.38}
        enableDamping
      />
      <FrameWaiter waiterRef={waiterRef} />
    </>
  )
}

function CanvasBridge({
  canvasRef,
}: {
  canvasRef: MutableRefObject<HTMLCanvasElement | null>
}) {
  const { gl } = useThree()
  useEffect(() => {
    canvasRef.current = gl.domElement
  }, [canvasRef, gl])
  return null
}

export const StudioScene = forwardRef<StudioHandle, StudioSceneProps>(
  function StudioScene({ look, captureMode }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const angleRef = useRef(0)
    const waiterRef = useRef<(() => void) | null>(null)

    useImperativeHandle(ref, () => ({
      getCanvas: () => canvasRef.current,
      setAngle: (radians: number) => {
        angleRef.current = radians
      },
      setCaptureMode: () => undefined,
      waitForFrame: () =>
        new Promise((resolve) => {
          waiterRef.current = resolve
        }),
    }))

    return (
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [2.15, 2.35, 2.55], fov: 34 }}
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: false }}
        data-testid="studio-canvas"
      >
        <CanvasBridge canvasRef={canvasRef} />
        <SceneContent
          look={look}
          captureMode={captureMode}
          angleRef={angleRef}
          waiterRef={waiterRef}
        />
      </Canvas>
    )
  },
)
