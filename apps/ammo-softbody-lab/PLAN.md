# Soft-Body Physics Lab — MVP Plan

## Goal

Give a single user a browser lab to poke, pull, and launch balls at three tactile Ammo.js soft-body scenes and feel gravity, stiffness, damping, and wind change live.

## MVP scope

**In**

- One local session, no accounts, no persistence beyond the current tab.
- Three switchable scenes of everyday/geometric objects: jelly cube drop and bounce, hanging cloth curtain, elastic rope bridge.
- Pointer interaction: click/drag to poke or pull soft bodies, and launch rigid balls at them.
- Live sliders for gravity, stiffness/elasticity, damping, and wind.
- Spawn Jelly, Reset Scene, Pause, and an FPS counter.
- Client-only Bullet (Ammo.js WASM) + Three.js. No API keys, no backend.

**Out**

- Character, cloth-on-avatar, or any human/body simulation.
- Scene authoring, mesh import, or saving/sharing lab presets.
- Multiplayer, networking, or a physics server.
- Mobile-first editor chrome beyond a usable stacked layout.

## Vertical slices

1. **Lab shell** — Vite React app with a WebGL canvas, scene tabs, and a control rail so the page is immediately usable.
2. **Jelly drop** — Volumetric soft cubes and spheres fall, squash on platforms, and collide with each other; Spawn Jelly adds more.
3. **Cloth curtain** — A pinned cloth mesh hangs, ripples in wind, and reacts to launched balls and pointer pulls.
4. **Rope bridge** — Multi-segment soft ropes span two posts with hanging weights; pulling a rope or dropping a ball sags the span.
5. **Live physics controls** — Gravity, stiffness, damping, wind, pause, reset, and FPS update the running world without a reload.

## Stack

| Choice | Rationale |
| --- | --- |
| Vite + React + TypeScript | Fast local lab shell with typed UI state and a static production build. |
| Bun | Install and scripts for this app, with `minimumReleaseAge` pinned in `bunfig.toml`. |
| shadcn/ui (Lyra) | Sharp, compact controls that fit a tool UI without custom component work. |
| `three` | Direct WebGL scene graph for deforming soft-body meshes every frame. |
| `ammojs-typed` WASM | Typed Bullet soft-body world (`btSoftRigidDynamicsWorld`) with no extra native toolchain. |

## Deferred

- Tearable cloth, plastic deformation, and two-way fracture.
- Custom mesh upload and per-object material presets.
- Replay recording, slow-motion capture, and shareable URLs.
- WebGPU renderer and multithreaded Ammo builds.
