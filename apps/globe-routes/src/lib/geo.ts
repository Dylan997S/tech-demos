export interface CountryFeature {
  type: "Feature"
  properties: {
    ADMIN?: string
    NAME?: string
    NAME_LONG?: string
    [key: string]: unknown
  }
  geometry: {
    type: string
    coordinates: unknown
  }
}

export interface CountryCollection {
  type: "FeatureCollection"
  features: CountryFeature[]
}

export function countryName(feature: CountryFeature): string {
  return (
    feature.properties.ADMIN ||
    feature.properties.NAME_LONG ||
    feature.properties.NAME ||
    "Unknown"
  )
}

type Ring = number[][]
type Polygon = Ring[]
type MultiPolygon = Polygon[]

export function forEachPolygon(
  feature: CountryFeature,
  visit: (polygon: Polygon) => void,
) {
  const { type, coordinates } = feature.geometry
  if (type === "Polygon") {
    visit(coordinates as Polygon)
    return
  }
  if (type === "MultiPolygon") {
    for (const polygon of coordinates as MultiPolygon) {
      visit(polygon)
    }
  }
}
