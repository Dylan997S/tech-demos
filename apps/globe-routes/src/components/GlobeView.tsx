import { useEffect, useRef } from "react"
import Globe, { type GlobeInstance } from "globe.gl"
import * as THREE from "three"
import {
  CARRIER_BY_ID,
  HUB,
  type Destination,
  type GlobeStyle,
  type RouteArc,
} from "@/data/shipments"
import {
  renderEarthTexture,
  renderStarfield,
  solidGlobeTexture,
} from "@/lib/earthTexture"
import { countryName, type CountryCollection, type CountryFeature } from "@/lib/geo"

export interface GlobePoint {
  id: string
  city: string
  country: string
  lat: number
  lng: number
  isHub?: boolean
  destId?: string
}

interface GlobeViewProps {
  arcs: RouteArc[]
  destinations: Destination[]
  style: GlobeStyle
  autoRotate: boolean
  selectedId: string | null
  flyTo: { lat: number; lng: number; nonce: number } | null
  onSelectDestination: (id: string) => void
  onSelectCountry: (geoName: string) => void
  onReady: () => void
}

declare global {
  interface Window {
    __globeRoutes?: {
      ready: boolean
      getScreenCoords: (lat: number, lng: number) => { x: number; y: number }
      canvasCount: () => number
    }
  }
}

export function GlobeView({
  arcs,
  destinations,
  style,
  autoRotate,
  selectedId,
  flyTo,
  onSelectDestination,
  onSelectCountry,
  onReady,
}: GlobeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<GlobeInstance | null>(null)
  const countriesRef = useRef<CountryCollection | null>(null)
  const texturesRef = useRef<Partial<Record<GlobeStyle, string>>>({})
  const selectDestRef = useRef(onSelectDestination)
  const selectCountryRef = useRef(onSelectCountry)
  const readyRef = useRef(onReady)
  const styleRef = useRef(style)

  useEffect(() => {
    selectDestRef.current = onSelectDestination
    selectCountryRef.current = onSelectCountry
    readyRef.current = onReady
    styleRef.current = style
  }, [onSelectDestination, onSelectCountry, onReady, style])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const globe = new Globe(container, { animateIn: false })
    globeRef.current = globe
    globe
      .width(container.clientWidth)
      .height(container.clientHeight)
      .backgroundColor("#05070d")
      .backgroundImageUrl(renderStarfield())
      .showAtmosphere(true)
      .atmosphereColor("#9ecbff")
      .atmosphereAltitude(0.18)
      .globeImageUrl(solidGlobeTexture("day"))
      .showGraticules(false)
      .pointOfView({ lat: 18, lng: 110, altitude: 2.15 }, 0)

    const material = globe.globeMaterial() as THREE.MeshPhongMaterial
    material.color = new THREE.Color("#1d6fa5")
    material.shininess = 8
    material.emissive = new THREE.Color("#000000")

    globe
      .arcStartLat("startLat")
      .arcStartLng("startLng")
      .arcEndLat("endLat")
      .arcEndLng("endLng")
      .arcColor((arc: object) => CARRIER_BY_ID[(arc as RouteArc).carrier].glow)
      .arcStroke((arc: object) => ((arc as RouteArc).carrier === "sea" ? 0.55 : 0.85))
      .arcAltitudeAutoScale(0.38)
      .arcDashLength(0.42)
      .arcDashGap(0.16)
      .arcDashInitialGap((arc: object) => ((arc as RouteArc).carrier === "sea" ? 0.4 : 0.1))
      .arcDashAnimateTime((arc: object) => {
        const carrier = (arc as RouteArc).carrier
        if (carrier === "express") return 1400
        if (carrier === "standard") return 2300
        return 4200
      })
      .arcLabel((arc: object) => {
        const item = arc as RouteArc
        return `${CARRIER_BY_ID[item.carrier].label} · ${item.orders.toLocaleString()} orders`
      })

    globe
      .pointLat("lat")
      .pointLng("lng")
      .pointAltitude(0.012)
      .pointRadius((point: object) => ((point as GlobePoint).isHub ? 0.7 : 0.48))
      .pointColor((point: object) =>
        (point as GlobePoint).isHub ? "#fbbf24" : "#f8fafc",
      )
      .pointLabel((point: object) => {
        const item = point as GlobePoint
        return item.isHub ? `${item.city} · Asia fulfillment hub` : `${item.city}, ${item.country}`
      })
      .onPointClick((point: object) => {
        const item = point as GlobePoint
        if (item.destId) selectDestRef.current(item.destId)
      })

    globe
      .labelLat("lat")
      .labelLng("lng")
      .labelText("city")
      .labelSize(0.85)
      .labelDotRadius(0.18)
      .labelAltitude(0.016)
      .labelColor(() => "rgba(255,255,255,0.92)")
      .labelResolution(2)

    globe
      .ringsData([{ lat: HUB.lat, lng: HUB.lng }])
      .ringLat("lat")
      .ringLng("lng")
      .ringColor(() => (t: number) => `rgba(251, 191, 36, ${Math.sqrt(1 - t)})`)
      .ringMaxRadius(3.2)
      .ringPropagationSpeed(2.2)
      .ringRepeatPeriod(900)

    globe
      .polygonCapColor(() => "rgba(255,255,255,0.02)")
      .polygonSideColor(() => "rgba(0,0,0,0)")
      .polygonStrokeColor(() => "rgba(255,255,255,0.16)")
      .polygonAltitude(0.006)
      .polygonLabel((feat: object) => countryName(feat as CountryFeature))
      .onPolygonClick((feat: object) => {
        selectCountryRef.current(countryName(feat as CountryFeature))
      })

    const controls = globe.controls()
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.55
    controls.enableDamping = true

    const resize = () => {
      if (!containerRef.current || !globeRef.current) return
      globeRef.current
        .width(containerRef.current.clientWidth)
        .height(containerRef.current.clientHeight)
    }
    window.addEventListener("resize", resize)

    window.__globeRoutes = {
      ready: false,
      getScreenCoords: (lat, lng) => globe.getScreenCoords(lat, lng, 0.02),
      canvasCount: () => container.querySelectorAll("canvas").length,
    }

    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch("/data/countries.geojson")
        if (response.ok) {
          countriesRef.current = (await response.json()) as CountryCollection
        }
      } catch {
        countriesRef.current = null
      }
      if (cancelled) return
      const collection = countriesRef.current
      if (collection) {
        globe.polygonsData(collection.features)
      }
      texturesRef.current = {}
      applyStyle(globe, styleRef.current, collection, texturesRef.current)
      if (window.__globeRoutes) window.__globeRoutes.ready = true
      readyRef.current()
    }
    void load()

    return () => {
      cancelled = true
      window.removeEventListener("resize", resize)
      globe._destructor()
      container.replaceChildren()
      globeRef.current = null
      delete window.__globeRoutes
    }
  }, [])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    globe.arcsData(arcs)
  }, [arcs])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    const points: GlobePoint[] = [
      {
        id: HUB.id,
        city: HUB.city,
        country: HUB.country,
        lat: HUB.lat,
        lng: HUB.lng,
        isHub: true,
      },
      ...destinations.map((item) => ({
        id: item.id,
        destId: item.id,
        city: item.city,
        country: item.country,
        lat: item.lat,
        lng: item.lng,
      })),
    ]
    globe.pointsData(points)
    globe.labelsData(points)
  }, [destinations])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    applyStyle(globe, style, countriesRef.current, texturesRef.current)
    const material = globe.globeMaterial() as THREE.MeshPhongMaterial
    material.color = new THREE.Color(
      style === "night" ? "#d7efe4" : style === "vector" ? "#f4f1ea" : "#ffffff",
    )
    material.emissive = new THREE.Color(style === "night" ? "#143044" : "#000000")
    material.emissiveIntensity = style === "night" ? 0.55 : 0
    globe.atmosphereColor(style === "vector" ? "#d6d3cd" : "#9ecbff")
    globe.polygonStrokeColor(() =>
      style === "vector" ? "rgba(70,64,54,0.45)" : "rgba(255,255,255,0.16)",
    )
    globe.labelColor(() =>
      style === "vector" ? "rgba(40,36,30,0.92)" : "rgba(255,255,255,0.92)",
    )
  }, [style])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    globe.controls().autoRotate = autoRotate
  }, [autoRotate])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe || !flyTo) return
    globe.controls().autoRotate = false
    globe.pointOfView({ lat: flyTo.lat, lng: flyTo.lng, altitude: 1.85 }, 1100)
  }, [flyTo])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    globe.pointColor((point: object) => {
      const item = point as GlobePoint
      if (item.isHub) return "#fbbf24"
      if (item.destId && item.destId === selectedId) return "#5eead4"
      return "#f8fafc"
    })
  }, [selectedId])

  return (
    <div
      ref={containerRef}
      data-testid="globe-canvas"
      className="absolute inset-0"
    />
  )
}

function applyStyle(
  globe: GlobeInstance,
  style: GlobeStyle,
  countries: CountryCollection | null,
  cache: Partial<Record<GlobeStyle, string>>,
) {
  if (!cache[style]) {
    cache[style] = renderEarthTexture(countries, style)
  }
  globe.globeImageUrl(cache[style] ?? solidGlobeTexture(style))
}
