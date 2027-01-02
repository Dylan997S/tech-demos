# Harborline Route Globe

Single-user browser demo of a 3D wholesale shipping globe. All lanes, volumes, and shipments are fictional sample data. No API keys, backend, or real customer records.

## Run

```bash
cd apps/globe-routes && bun install && bun run dev
```

Then open the local Vite URL shown in the terminal.

## What you can do

- Watch animated arcs from the Shenzhen hub, colored by Express Air, Standard Parcel, and Sea Freight
- Filter carriers, search by destination country or city, and toggle auto-rotate
- Click a destination node, country, or list item to fly the camera and open the summary drawer
- Switch Day / Night / Minimalist Vector globe styles
- Add a simulated custom route

Earth textures are generated locally from bundled Natural Earth country outlines, so the globe still renders if external image CDNs are blocked.
