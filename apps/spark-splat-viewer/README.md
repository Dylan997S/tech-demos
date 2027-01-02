# Spark Splat Viewer

Interactive 3D Gaussian Splatting demo using World Labs Spark and Three.js. Bundled scenes render immediately with no API keys or backend.

## Run

```bash
cd apps/spark-splat-viewer && bun install && bun run dev
```

Then open the local Vite URL. Drag in a `.splat`, `.ply`, or `.spz` file to view your own capture.

## Scripts

- `bun run dev` — start the viewer
- `bun run build` — typecheck and production build
- `bun run generate-scenes` — rewrite the bundled `.splat` demo scenes
