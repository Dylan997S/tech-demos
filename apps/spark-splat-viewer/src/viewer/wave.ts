import { dyno } from "@sparkjsdev/spark"

const f = (value: number) => dyno.dynoConst("float", value)

export function createWaveUniforms() {
  return {
    time: dyno.dynoFloat(0, "waveTime"),
    amplitude: dyno.dynoFloat(0, "waveAmp"),
  }
}

export function createWaveModifier(uniforms: ReturnType<typeof createWaveUniforms>) {
  return dyno.dynoBlock(
    { gsplat: dyno.Gsplat },
    { gsplat: dyno.Gsplat },
    ({ gsplat }) => {
      if (!gsplat) {
        throw new Error("Wave modifier requires a gsplat input")
      }
      const { center, opacity, x, y, z } = dyno.splitGsplat(gsplat).outputs
      const wave = dyno.sin(dyno.add(dyno.mul(x, f(4.2)), uniforms.time))
      const breath = dyno.sin(
        dyno.add(dyno.mul(uniforms.time, f(1.4)), dyno.mul(z, f(2.1))),
      )
      const lift = dyno.mul(
        dyno.add(wave, dyno.mul(breath, f(0.45))),
        uniforms.amplitude,
      )
      const nextCenter = dyno.combine({
        vector: center,
        y: dyno.add(y, lift),
      })
      const pulse = dyno.add(f(0.92), dyno.mul(breath, dyno.mul(uniforms.amplitude, f(1.6))))
      return {
        gsplat: dyno.combineGsplat({
          gsplat,
          center: nextCenter,
          opacity: dyno.mul(opacity, pulse),
        }),
      }
    },
  )
}
