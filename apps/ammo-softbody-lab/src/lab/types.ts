export type SceneId = "jelly" | "cloth" | "rope"

export type LabParams = {
  gravity: number
  stiffness: number
  damping: number
  wind: number
}

export const DEFAULT_PARAMS: LabParams = {
  gravity: 9.8,
  stiffness: 0.72,
  damping: 0.08,
  wind: 3.6,
}

export const SCENE_COPY: Record<
  SceneId,
  { title: string; blurb: string }
> = {
  jelly: {
    title: "Jelly Cube Drop & Bounce",
    blurb: "Squishy cubes and spheres fall onto platforms and collide.",
  },
  cloth: {
    title: "Hanging Cloth Curtain",
    blurb: "A pinned curtain ripples in wind and yields to balls and pulls.",
  },
  rope: {
    title: "Elastic Rope Bridge",
    blurb: "Soft ropes sag under hanging weights and launched balls.",
  },
}
