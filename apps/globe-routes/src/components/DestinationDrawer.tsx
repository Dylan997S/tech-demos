import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  CARRIER_BY_ID,
  HUB,
  type Destination,
  type RecentShipment,
  type RouteArc,
} from "@/data/shipments"

interface DestinationDrawerProps {
  destination: Destination | null
  arcs: RouteArc[]
  shipments: RecentShipment[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DestinationDrawer({
  destination,
  arcs,
  shipments,
  open,
  onOpenChange,
}: DestinationDrawerProps) {
  const destArcs = destination
    ? arcs.filter((item) => item.destId === destination.id)
    : []
  const destShipments = destination
    ? shipments.filter((item) => item.destId === destination.id)
    : []
  const volume = destArcs.reduce((sum, item) => sum + item.orders, 0)
  const avgTransit =
    destArcs.length && destination
      ? destArcs.reduce(
          (sum, item) => sum + destination.avgTransitDays[item.carrier],
          0,
        ) / destArcs.length
      : 0

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full border-border/70 bg-background/95 sm:max-w-md"
        data-testid="destination-drawer"
      >
        {destination ? (
          <>
            <SheetHeader>
              <SheetTitle data-testid="destination-title">
                {destination.city}
              </SheetTitle>
              <SheetDescription>
                {destination.country} · {destination.region} · fictional sample
                lane from {HUB.city}
              </SheetDescription>
            </SheetHeader>
            <ScrollArea className="h-[calc(100vh-8rem)] px-4 pb-6">
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Order volume" value={volume.toLocaleString()} testId="order-volume" />
                <Stat
                  label="Avg transit"
                  value={`${avgTransit.toFixed(1)} days`}
                  testId="avg-transit"
                />
              </div>
              <Separator className="my-4" />
              <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Top categories
              </p>
              <div className="mb-4 flex flex-wrap gap-2">
                {destination.topCategories.map((category) => (
                  <Badge key={category} variant="secondary">
                    {category}
                  </Badge>
                ))}
              </div>
              <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Active carriers
              </p>
              <div className="mb-4 flex flex-wrap gap-2">
                {destArcs.map((item) => (
                  <Badge
                    key={item.id}
                    variant="outline"
                    style={{ borderColor: CARRIER_BY_ID[item.carrier].color }}
                  >
                    {CARRIER_BY_ID[item.carrier].label}
                  </Badge>
                ))}
              </div>
              <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Recent shipments
              </p>
              <ul className="space-y-3" data-testid="recent-shipments">
                {destShipments.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-border/70 bg-card px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{item.id}</span>
                      <Badge variant="secondary">{item.status}</Badge>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {CARRIER_BY_ID[item.carrier].label} · {item.category} ·{" "}
                      {item.units} units
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Departed {item.departed}
                      {item.etaDays > 0 ? ` · ETA ${item.etaDays}d` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function Stat({
  label,
  value,
  testId,
}: {
  label: string
  value: string
  testId: string
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-card px-3 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-medium" data-testid={testId}>
        {value}
      </p>
    </div>
  )
}
