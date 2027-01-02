import { useMemo, useState } from "react"
import { AddRouteDialog, type CustomRouteInput } from "@/components/AddRouteDialog"
import { ControlPanel } from "@/components/ControlPanel"
import { DestinationDrawer } from "@/components/DestinationDrawer"
import { GlobeView } from "@/components/GlobeView"
import {
  DESTINATIONS,
  HUB,
  RECENT_SHIPMENTS,
  SAMPLE_ARCS,
  destinationsForCountry,
  destinationById,
  type CarrierId,
  type Destination,
  type GlobeStyle,
  type RecentShipment,
  type RouteArc,
} from "@/data/shipments"

const ALL_CARRIERS: CarrierId[] = ["express", "standard", "sea"]

export default function App() {
  const [query, setQuery] = useState("")
  const [carriers, setCarriers] = useState<CarrierId[]>(ALL_CARRIERS)
  const [autoRotate, setAutoRotate] = useState(true)
  const [style, setStyle] = useState<GlobeStyle>("day")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [customDestinations, setCustomDestinations] = useState<Destination[]>([])
  const [customArcs, setCustomArcs] = useState<RouteArc[]>([])
  const [customShipments, setCustomShipments] = useState<RecentShipment[]>([])
  const [flyTo, setFlyTo] = useState<{ lat: number; lng: number; nonce: number } | null>(
    null,
  )

  const destinations = useMemo(
    () => [...DESTINATIONS, ...customDestinations],
    [customDestinations],
  )
  const arcs = useMemo(() => [...SAMPLE_ARCS, ...customArcs], [customArcs])
  const shipments = useMemo(
    () => [...RECENT_SHIPMENTS, ...customShipments],
    [customShipments],
  )

  const filteredDestinations = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return destinations.filter((destination) => {
      const matchesQuery =
        !needle ||
        destination.city.toLowerCase().includes(needle) ||
        destination.country.toLowerCase().includes(needle)
      const hasVisibleArc = arcs.some(
        (arc) => arc.destId === destination.id && carriers.includes(arc.carrier),
      )
      return matchesQuery && hasVisibleArc
    })
  }, [arcs, carriers, destinations, query])

  const visibleArcs = useMemo(() => {
    const allowed = new Set(filteredDestinations.map((item) => item.id))
    return arcs.filter(
      (arc) => carriers.includes(arc.carrier) && allowed.has(arc.destId),
    )
  }, [arcs, carriers, filteredDestinations])

  const visibleDestinations = useMemo(() => {
    const ids = new Set(visibleArcs.map((arc) => arc.destId))
    return destinations.filter((item) => ids.has(item.id))
  }, [destinations, visibleArcs])

  const selected = selectedId
    ? destinationById(selectedId, customDestinations) ?? null
    : null

  const selectDestination = (id: string) => {
    const destination = destinationById(id, customDestinations)
    if (!destination) return
    setSelectedId(id)
    setDrawerOpen(true)
    setAutoRotate(false)
    setFlyTo({ lat: destination.lat, lng: destination.lng, nonce: Date.now() })
  }

  const selectCountry = (geoName: string) => {
    const matches = destinationsForCountry(geoName, customDestinations).filter((item) =>
      visibleDestinations.some((visible) => visible.id === item.id),
    )
    const destination = matches.sort((a, b) => b.orderVolume - a.orderVolume)[0]
    if (destination) selectDestination(destination.id)
  }

  const toggleCarrier = (id: CarrierId) => {
    setCarriers((current) => {
      if (current.includes(id)) {
        const next = current.filter((item) => item !== id)
        return next.length ? next : current
      }
      return [...current, id]
    })
  }

  const addCustomRoute = (input: CustomRouteInput) => {
    const id = `custom-${Date.now()}`
    const destination: Destination = {
      id,
      city: input.city,
      country: input.country,
      geoName: input.country,
      region: input.region,
      lat: input.lat,
      lng: input.lng,
      orderVolume: 640,
      avgTransitDays: { express: 5, standard: 11, sea: 24 },
      topCategories: ["Simulated assortment", "Sample replenishment"],
    }
    const arc: RouteArc = {
      id: `${id}-${input.carrier}`,
      destId: id,
      carrier: input.carrier,
      startLat: HUB.lat,
      startLng: HUB.lng,
      endLat: input.lat,
      endLng: input.lng,
      orders: 640,
      custom: true,
    }
    const shipment: RecentShipment = {
      id: `HL-SIM-${id.slice(-4)}`,
      destId: id,
      carrier: input.carrier,
      category: "Simulated assortment",
      units: 120,
      departed: "2026-12-30",
      etaDays: destination.avgTransitDays[input.carrier],
      status: "In transit",
    }
    setCustomDestinations((current) => [...current, destination])
    setCustomArcs((current) => [...current, arc])
    setCustomShipments((current) => [...current, shipment])
    setQuery("")
    setCarriers((current) =>
      current.includes(input.carrier) ? current : [...current, input.carrier],
    )
    setSelectedId(id)
    setDrawerOpen(true)
    setAutoRotate(false)
    setFlyTo({ lat: input.lat, lng: input.lng, nonce: Date.now() })
  }

  return (
    <div className="relative h-svh w-screen overflow-hidden bg-[#05070d] text-white">
      <GlobeView
        arcs={visibleArcs}
        destinations={visibleDestinations}
        style={style}
        autoRotate={autoRotate && !drawerOpen}
        selectedId={selectedId}
        flyTo={flyTo}
        onSelectDestination={selectDestination}
        onSelectCountry={selectCountry}
        onReady={() => setReady(true)}
      />

      {!ready ? (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center bg-[#05070d] text-sm text-white/70"
          data-testid="globe-loading"
        >
          Loading offline globe…
        </div>
      ) : null}

      <div data-testid="globe-ready" data-ready={ready ? "true" : "false"} />

      <ControlPanel
        query={query}
        onQueryChange={setQuery}
        carriers={carriers}
        onToggleCarrier={toggleCarrier}
        autoRotate={autoRotate}
        onAutoRotateChange={setAutoRotate}
        style={style}
        onStyleChange={setStyle}
        destinations={filteredDestinations}
        visibleArcCount={visibleArcs.length}
        onSelectDestination={selectDestination}
        onAddRoute={() => setAddOpen(true)}
      />

      <div className="pointer-events-none absolute right-4 bottom-4 z-20 rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-white/75 backdrop-blur-md">
        Click a destination node or country to inspect volume, transit, and recent
        fictional shipments.
      </div>

      <DestinationDrawer
        destination={selected}
        arcs={arcs}
        shipments={shipments}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />

      <AddRouteDialog open={addOpen} onOpenChange={setAddOpen} onAdd={addCustomRoute} />
    </div>
  )
}
