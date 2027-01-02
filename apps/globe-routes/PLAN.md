# Globe Routes — MVP Plan

**Goal:** A single-user browser demo of a 3D wholesale shipping globe with fictional Asia-hub routes, filters, and destination inspection.

## MVP scope

- One local user, no accounts, no backend, no API keys, no real customer data.
- Preloaded fictional cross-border wholesale arcs from an Asia fulfillment hub to North America, Europe, Latin America, and Oceania.
- Animated carrier-colored arcs, carrier filters, destination search, auto-rotate, camera fly-to, and a destination summary drawer.
- Day / Night / Minimalist Vector globe styles plus a simulated custom route.
- Offline-safe procedural earth textures so the globe never renders blank if CDNs are blocked.

## Explicit outs

- Live carrier APIs, tracking webhooks, maps tiles, or geocoding services.
- Auth, multi-user sync, persistence beyond in-memory session state.
- Real shipment, merchant, or PII data.
- Mobile-native apps, print/export, or analytics dashboards.

## Vertical slices

1. **Globe never blank** — Vite + React shell renders a 3D globe from local procedural textures.
2. **Routes visible** — ~25 fictional arcs animate from the Asia hub, colored by Express Air / Standard Parcel / Sea Freight.
3. **Find a lane** — Carrier pills and country/city search narrow the visible arcs.
4. **Inspect a destination** — Clicking a node or country flies the camera and opens volume, transit, categories, and recent shipments.
5. **Play with the scene** — Auto-rotate, globe style switch, and adding a custom simulated route.

## Stack

- **Vite + React + TypeScript** — fast local demo with a typed UI.
- **Bun** — install and scripts, with `minimumReleaseAge` before any package fetch.
- **globe.gl + three** — WebGL globe, arcs, points, and camera flights without a backend.
- **shadcn/ui (minimalist)** — small set of accessible controls for filters, search, drawer, and dialogs.
- **Procedural canvas textures + bundled GeoJSON** — earth styles and country hit-testing with zero CDN image dependency.

## Deferred

- Historical playback, multi-hub networks, and saved custom routes.
- Real GIS layers, weather, or port congestion overlays.
- Shareable URLs and screenshot export.
