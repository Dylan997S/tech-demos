import AmmoFactory from "ammojs-typed/wasm"
import ammoWasmUrl from "ammojs-typed/ammo.wasm.wasm?url"

export type AmmoModule = Awaited<ReturnType<typeof AmmoFactory>>

type AmmoFactoryFn = typeof AmmoFactory & {
  call: (thisArg: object, config?: Record<string, unknown>) => Promise<AmmoModule>
}

let ammoPromise: Promise<AmmoModule> | null = null

export function loadAmmo(): Promise<AmmoModule> {
  if (!ammoPromise) {
    const factory = AmmoFactory as AmmoFactoryFn
    ammoPromise = factory
      .call(
        {},
        {
          locateFile(path: string) {
            return path.endsWith(".wasm") ? ammoWasmUrl : path
          },
        },
      )
      .then((ammo) => {
        // ammojs-typed 1.1.0 WASM exports malloc but not free; CreateFromTriMesh needs both.
        if (typeof ammo._free !== "function") {
          ammo._free = () => undefined
        }
        return ammo
      })
  }
  return ammoPromise
}
