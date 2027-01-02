export type CarrierId = "express" | "standard" | "sea"
export type GlobeStyle = "day" | "night" | "vector"
export type Region =
  | "North America"
  | "Europe"
  | "Latin America"
  | "Oceania"

export interface Carrier {
  id: CarrierId
  label: string
  color: string
  glow: string
}

export interface Hub {
  id: string
  city: string
  country: string
  geoName: string
  lat: number
  lng: number
}

export interface Destination {
  id: string
  city: string
  country: string
  geoName: string
  region: Region
  lat: number
  lng: number
  orderVolume: number
  avgTransitDays: Record<CarrierId, number>
  topCategories: string[]
}

export interface RouteArc {
  id: string
  destId: string
  carrier: CarrierId
  startLat: number
  startLng: number
  endLat: number
  endLng: number
  orders: number
  custom?: boolean
}

export interface RecentShipment {
  id: string
  destId: string
  carrier: CarrierId
  category: string
  units: number
  departed: string
  etaDays: number
  status: "In transit" | "Customs" | "Out for delivery" | "Delivered"
}

export const CARRIERS: Carrier[] = [
  {
    id: "express",
    label: "Express Air",
    color: "#5eead4",
    glow: "rgba(94, 234, 212, 0.95)",
  },
  {
    id: "standard",
    label: "Standard Parcel",
    color: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.95)",
  },
  {
    id: "sea",
    label: "Sea Freight",
    color: "#60a5fa",
    glow: "rgba(96, 165, 250, 0.95)",
  },
]

export const CARRIER_BY_ID: Record<CarrierId, Carrier> = {
  express: CARRIERS[0],
  standard: CARRIERS[1],
  sea: CARRIERS[2],
}

export const HUB: Hub = {
  id: "hub-szx",
  city: "Shenzhen",
  country: "China",
  geoName: "China",
  lat: 22.5431,
  lng: 114.0579,
}

export const DESTINATIONS: Destination[] = [
  dest("lax", "Los Angeles", "United States", "United States of America", "North America", 34.0522, -118.2437, 18420, { express: 4, standard: 9, sea: 22 }, ["Consumer electronics", "Home textiles", "Small appliances"]),
  dest("jfk", "New York", "United States", "United States of America", "North America", 40.7128, -74.006, 16110, { express: 5, standard: 10, sea: 24 }, ["Apparel", "Beauty", "Accessories"]),
  dest("sea", "Seattle", "United States", "United States of America", "North America", 47.6062, -122.3321, 7420, { express: 4, standard: 8, sea: 21 }, ["Outdoor gear", "Kitchenware"]),
  dest("ord", "Chicago", "United States", "United States of America", "North America", 41.8781, -87.6298, 9180, { express: 5, standard: 9, sea: 23 }, ["Hardware", "Packaging"]),
  dest("mia", "Miami", "United States", "United States of America", "North America", 25.7617, -80.1918, 6890, { express: 5, standard: 10, sea: 20 }, ["Resort wear", "Personal care"]),
  dest("yyz", "Toronto", "Canada", "Canada", "North America", 43.6532, -79.3832, 8340, { express: 5, standard: 10, sea: 25 }, ["Winter apparel", "Home goods"]),
  dest("yvr", "Vancouver", "Canada", "Canada", "North America", 49.2827, -123.1207, 5120, { express: 4, standard: 9, sea: 19 }, ["Wellness", "Pantry"]),
  dest("mex", "Mexico City", "Mexico", "Mexico", "North America", 19.4326, -99.1332, 7760, { express: 6, standard: 11, sea: 26 }, ["Footwear", "Toys"]),
  dest("rtm", "Rotterdam", "Netherlands", "Netherlands", "Europe", 51.9244, 4.4777, 11240, { express: 6, standard: 12, sea: 28 }, ["Furniture parts", "Garden"]),
  dest("ham", "Hamburg", "Germany", "Germany", "Europe", 53.5511, 9.9937, 9680, { express: 6, standard: 12, sea: 29 }, ["Auto accessories", "Tools"]),
  dest("lhr", "London", "United Kingdom", "United Kingdom", "Europe", 51.5074, -0.1278, 13950, { express: 5, standard: 11, sea: 27 }, ["Fashion", "Stationery"]),
  dest("cdg", "Paris", "France", "France", "Europe", 48.8566, 2.3522, 8870, { express: 6, standard: 11, sea: 27 }, ["Fragrance", "Tableware"]),
  dest("mxp", "Milan", "Italy", "Italy", "Europe", 45.4642, 9.19, 6540, { express: 6, standard: 12, sea: 28 }, ["Leather goods", "Lighting"]),
  dest("mad", "Madrid", "Spain", "Spain", "Europe", 40.4168, -3.7038, 5980, { express: 6, standard: 12, sea: 26 }, ["Ceramics", "Apparel"]),
  dest("waw", "Warsaw", "Poland", "Poland", "Europe", 52.2297, 21.0122, 4710, { express: 6, standard: 12, sea: 30 }, ["DIY", "Consumer electronics"]),
  dest("gru", "São Paulo", "Brazil", "Brazil", "Latin America", -23.5558, -46.6396, 10220, { express: 7, standard: 13, sea: 32 }, ["Mobile accessories", "Footwear"]),
  dest("scl", "Santiago", "Chile", "Chile", "Latin America", -33.4489, -70.6693, 4380, { express: 8, standard: 14, sea: 34 }, ["Mining PPE", "Outdoor"]),
  dest("bog", "Bogotá", "Colombia", "Colombia", "Latin America", 4.711, -74.0721, 5210, { express: 7, standard: 13, sea: 31 }, ["Coffee gear", "Apparel"]),
  dest("lim", "Lima", "Peru", "Peru", "Latin America", -12.0464, -77.0428, 3890, { express: 8, standard: 14, sea: 33 }, ["Textiles", "Kitchenware"]),
  dest("eze", "Buenos Aires", "Argentina", "Argentina", "Latin America", -34.6037, -58.3816, 5640, { express: 8, standard: 14, sea: 35 }, ["Leather", "Wine accessories"]),
  dest("syd", "Sydney", "Australia", "Australia", "Oceania", -33.8688, 151.2093, 9460, { express: 5, standard: 10, sea: 18 }, ["Surf lifestyle", "Home fragrance"]),
  dest("mel", "Melbourne", "Australia", "Australia", "Oceania", -37.8136, 144.9631, 7120, { express: 5, standard: 10, sea: 19 }, ["Cafe equipment", "Apparel"]),
  dest("bne", "Brisbane", "Australia", "Australia", "Oceania", -27.4698, 153.0251, 4680, { express: 5, standard: 10, sea: 18 }, ["Outdoor", "Pet supplies"]),
  dest("akl", "Auckland", "New Zealand", "New Zealand", "Oceania", -36.8509, 174.7645, 3540, { express: 6, standard: 11, sea: 20 }, ["Wool goods", "Adventure gear"]),
]

export const SAMPLE_ARCS: RouteArc[] = [
  arc("lax", "express", 2460),
  arc("lax", "sea", 6120),
  arc("jfk", "express", 3180),
  arc("sea", "express", 1540),
  arc("ord", "standard", 2210),
  arc("mia", "sea", 2740),
  arc("yyz", "standard", 1980),
  arc("yvr", "sea", 1660),
  arc("mex", "standard", 1870),
  arc("rtm", "sea", 5340),
  arc("ham", "sea", 4210),
  arc("lhr", "express", 2890),
  arc("cdg", "standard", 1760),
  arc("mxp", "standard", 1320),
  arc("mad", "standard", 1180),
  arc("waw", "express", 980),
  arc("gru", "sea", 4470),
  arc("scl", "standard", 860),
  arc("bog", "express", 740),
  arc("lim", "standard", 690),
  arc("eze", "sea", 1930),
  arc("syd", "express", 2110),
  arc("mel", "sea", 2680),
  arc("bne", "express", 920),
  arc("akl", "standard", 810),
]

export const RECENT_SHIPMENTS: RecentShipment[] = DESTINATIONS.flatMap((destination, index) => {
  const carriers = SAMPLE_ARCS.filter((item) => item.destId === destination.id).map(
    (item) => item.carrier,
  )
  const primary = carriers[0] ?? "standard"
  const secondary = carriers[1] ?? primary
  return [
    shipment(destination, index, 1, primary, destination.topCategories[0], 420, "2026-12-28", destination.avgTransitDays[primary], "In transit"),
    shipment(destination, index, 2, secondary, destination.topCategories[1] ?? destination.topCategories[0], 260, "2026-12-24", Math.max(1, destination.avgTransitDays[secondary] - 3), "Customs"),
    shipment(destination, index, 3, primary, destination.topCategories[0], 180, "2026-12-18", 0, "Delivered"),
  ]
})

export function destinationById(id: string, extras: Destination[] = []): Destination | undefined {
  return [...DESTINATIONS, ...extras].find((item) => item.id === id)
}

export function destinationsForCountry(
  geoName: string,
  extras: Destination[] = [],
): Destination[] {
  const needle = geoName.toLowerCase()
  return [...DESTINATIONS, ...extras].filter(
    (item) =>
      item.geoName.toLowerCase() === needle ||
      item.country.toLowerCase() === needle,
  )
}

function dest(
  id: string,
  city: string,
  country: string,
  geoName: string,
  region: Region,
  lat: number,
  lng: number,
  orderVolume: number,
  avgTransitDays: Record<CarrierId, number>,
  topCategories: string[],
): Destination {
  return {
    id,
    city,
    country,
    geoName,
    region,
    lat,
    lng,
    orderVolume,
    avgTransitDays,
    topCategories,
  }
}

function arc(destId: string, carrier: CarrierId, orders: number): RouteArc {
  const destination = DESTINATIONS.find((item) => item.id === destId)
  if (!destination) {
    throw new Error(`Unknown destination ${destId}`)
  }
  return {
    id: `${destId}-${carrier}`,
    destId,
    carrier,
    startLat: HUB.lat,
    startLng: HUB.lng,
    endLat: destination.lat,
    endLng: destination.lng,
    orders,
  }
}

function shipment(
  destination: Destination,
  destIndex: number,
  seq: number,
  carrier: CarrierId,
  category: string,
  units: number,
  departed: string,
  etaDays: number,
  status: RecentShipment["status"],
): RecentShipment {
  return {
    id: `HL-${destination.id.toUpperCase()}-${destIndex + 10}${seq}`,
    destId: destination.id,
    carrier,
    category,
    units,
    departed,
    etaDays,
    status,
  }
}
