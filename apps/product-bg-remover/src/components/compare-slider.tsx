import { useId } from "react"

type CompareSliderProps = {
  beforeSrc: string
  afterSrc: string
  afterTransparent: boolean
  value: number
  onChange: (value: number) => void
}

export function CompareSlider({
  beforeSrc,
  afterSrc,
  afterTransparent,
  value,
  onChange,
}: CompareSliderProps) {
  const sliderId = useId()

  return (
    <div className="space-y-3">
      <div
        className="relative aspect-square overflow-hidden bg-muted ring-1 ring-foreground/10"
        data-testid="compare-stage"
      >
        <img
          src={afterSrc}
          alt="After background removal"
          className={`absolute inset-0 size-full object-contain ${afterTransparent ? "checkerboard" : ""}`}
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt="Original product photo"
            className="absolute inset-0 size-full object-contain"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.25)]"
          style={{ left: `${value}%` }}
        />
        <div className="pointer-events-none absolute top-3 left-3 bg-background/90 px-2 py-1 text-[0.625rem] font-semibold tracking-widest uppercase">
          Before
        </div>
        <div className="pointer-events-none absolute top-3 right-3 bg-background/90 px-2 py-1 text-[0.625rem] font-semibold tracking-widest uppercase">
          After
        </div>
      </div>
      <label className="sr-only" htmlFor={sliderId}>
        Before and after comparison
      </label>
      <input
        id={sliderId}
        data-testid="compare-slider"
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-foreground"
      />
    </div>
  )
}
