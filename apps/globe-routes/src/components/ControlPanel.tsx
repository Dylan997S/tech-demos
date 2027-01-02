import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import {
  CARRIERS,
  type CarrierId,
  type Destination,
  type GlobeStyle,
} from "@/data/shipments"

interface ControlPanelProps {
  query: string
  onQueryChange: (value: string) => void
  carriers: CarrierId[]
  onToggleCarrier: (id: CarrierId) => void
  autoRotate: boolean
  onAutoRotateChange: (value: boolean) => void
  style: GlobeStyle
  onStyleChange: (style: GlobeStyle) => void
  destinations: Destination[]
  visibleArcCount: number
  onSelectDestination: (id: string) => void
  onAddRoute: () => void
}

const STYLES: Array<{ id: GlobeStyle; label: string }> = [
  { id: "day", label: "Day" },
  { id: "night", label: "Night" },
  { id: "vector", label: "Vector" },
]

export function ControlPanel({
  query,
  onQueryChange,
  carriers,
  onToggleCarrier,
  autoRotate,
  onAutoRotateChange,
  style,
  onStyleChange,
  destinations,
  visibleArcCount,
  onSelectDestination,
  onAddRoute,
}: ControlPanelProps) {
  return (
    <aside
      className="pointer-events-auto absolute top-4 left-4 z-20 flex w-[min(100%-2rem,22rem)] flex-col gap-3 rounded-xl border border-white/10 bg-black/55 p-4 text-white shadow-2xl backdrop-blur-md"
      data-testid="control-panel"
    >
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-base font-medium tracking-tight">Harborline Globe</h1>
          <Badge variant="secondary">Fictional sample</Badge>
        </div>
        <p className="mt-1 text-xs text-white/70">
          Cross-border wholesale lanes from the Shenzhen hub. Demo data only.
        </p>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="destination-search" className="text-white/80">
          Search destination
        </Label>
        <Input
          id="destination-search"
          data-testid="destination-search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Country or city"
          className="border-white/15 bg-white/10 text-white placeholder:text-white/45"
        />
      </div>

      <div className="flex flex-wrap gap-1.5" data-testid="carrier-filters">
        {CARRIERS.map((carrier) => {
          const active = carriers.includes(carrier.id)
          return (
            <Button
              key={carrier.id}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              data-testid={`filter-${carrier.id}`}
              aria-pressed={active}
              onClick={() => onToggleCarrier(carrier.id)}
              className={
                active
                  ? "border-transparent text-black"
                  : "border-white/20 bg-white/5 text-white hover:bg-white/10"
              }
              style={active ? { backgroundColor: carrier.color } : undefined}
            >
              {carrier.label}
            </Button>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="auto-rotate" className="text-white/80">
          Auto-rotate
        </Label>
        <Switch
          id="auto-rotate"
          data-testid="auto-rotate"
          checked={autoRotate}
          onCheckedChange={onAutoRotateChange}
        />
      </div>

      <div className="grid gap-1.5">
        <p className="text-sm text-white/80">Globe style</p>
        <div className="grid grid-cols-3 gap-1.5">
          {STYLES.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={style === item.id ? "default" : "outline"}
              data-testid={`style-${item.id}`}
              onClick={() => onStyleChange(item.id)}
              className={
                style === item.id
                  ? ""
                  : "border-white/20 bg-white/5 text-white hover:bg-white/10"
              }
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <Button
        type="button"
        variant="secondary"
        data-testid="add-route"
        onClick={onAddRoute}
      >
        Add simulated route
      </Button>

      <div className="flex items-center justify-between text-xs text-white/60">
        <span data-testid="visible-arc-count">{visibleArcCount} visible arcs</span>
        <span>{destinations.length} destinations</span>
      </div>

      <ScrollArea className="h-40 rounded-md border border-white/10">
        <ul className="p-1" data-testid="destination-list">
          {destinations.map((destination) => (
            <li key={destination.id}>
              <button
                type="button"
                data-testid={`dest-${destination.id}`}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-white/10"
                onClick={() => onSelectDestination(destination.id)}
              >
                <span>
                  {destination.city}
                  <span className="text-white/50"> · {destination.country}</span>
                </span>
                <span className="text-[11px] text-white/45">{destination.region}</span>
              </button>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </aside>
  )
}
