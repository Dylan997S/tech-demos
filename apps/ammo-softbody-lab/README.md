# Soft-Body Physics Lab

A single-user browser lab for poking, pulling, and launching balls at three Ammo.js (Bullet WASM) soft-body scenes. Rendering uses Three.js. Everything runs in the client: no API keys and no backend.

## Run

```bash
cd apps/ammo-softbody-lab && bun install && bun run dev
```

Then open the local Vite URL shown in the terminal.

## What you can do

- Switch among **Jelly Cube Drop & Bounce**, **Hanging Cloth Curtain**, and **Elastic Rope Bridge**.
- Left-click or drag a soft body to poke or pull it. Click empty space to launch a ball.
- Right-drag to orbit, scroll to zoom.
- Tune **Gravity**, **Stiffness / Elasticity**, **Damping**, and **Wind** live.
- Use **Spawn Jelly**, **Reset Scene**, and **Pause**. The overlay shows FPS.

## Scripts

- `bun run dev` — start the lab
- `bun run build` — typecheck and produce a static build
- `bun run preview` — preview the production build
