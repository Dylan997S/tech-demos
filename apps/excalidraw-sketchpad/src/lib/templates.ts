import {
  convertToExcalidrawElements,
  FONT_FAMILY,
} from "@excalidraw/excalidraw"
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import type { TemplateId } from "@/lib/types"

const HAND = FONT_FAMILY.Excalifont

function box(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  backgroundColor: string,
) {
  return {
    type: "rectangle" as const,
    id,
    x,
    y,
    width,
    height,
    backgroundColor,
    fillStyle: "hachure" as const,
    strokeWidth: 2,
    roughness: 1,
    label: {
      text,
      fontFamily: HAND,
      fontSize: 20,
    },
  }
}

function arrow(x: number, y: number, width: number, height: number) {
  return {
    type: "arrow" as const,
    x,
    y,
    width: Math.abs(width),
    height: Math.abs(height),
    points: [
      [0, 0],
      [width, height],
    ] as [number, number][],
    strokeWidth: 2,
    roughness: 1,
    endArrowhead: "arrow" as const,
  }
}

function title(text: string, x: number, y: number, fontSize = 28) {
  return {
    type: "text" as const,
    x,
    y,
    text,
    fontFamily: HAND,
    fontSize,
    strokeColor: "#1e1e1e",
  }
}

export function createTemplateElements(templateId: TemplateId): ExcalidrawElement[] {
  if (templateId === "blank") {
    return []
  }

  if (templateId === "architecture") {
    return convertToExcalidrawElements([
      title("Local-First Architecture", 70, 28, 28),
      {
        type: "text",
        x: 72,
        y: 68,
        text: "Sketch once, keep the board here, export whenever you need a file.",
        fontFamily: HAND,
        fontSize: 16,
        strokeColor: "#495057",
      },
      box("user", 70, 150, 190, 96, "Person\nat the desk", "#ffec99"),
      box("ui", 340, 150, 230, 96, "React studio\n+ Excalidraw", "#a5d8ff"),
      box("store", 650, 150, 230, 96, "localStorage\nboards & scenes", "#b2f2bb"),
      box("offline", 70, 340, 190, 96, "Works offline\nno API keys", "#ffd8a8"),
      box("fonts", 340, 340, 230, 96, "Self-hosted\nExcalidraw fonts", "#d0bfff"),
      box("files", 650, 340, 230, 96, "PNG / SVG /\n.excalidraw files", "#ffc9c9"),
      arrow(260, 198, 80, 0),
      arrow(570, 198, 80, 0),
      arrow(455, 246, 0, 94),
      arrow(765, 246, 0, 94),
      arrow(165, 340, 0, -94),
      {
        type: "text",
        x: 70,
        y: 470,
        text: "Single-user studio  ·  no collaboration server  ·  import .excalidraw files",
        fontFamily: HAND,
        fontSize: 16,
        strokeColor: "#495057",
      },
    ])
  }

  if (templateId === "wireframe") {
    return convertToExcalidrawElements([
      title("Product Wireframe", 80, 28, 32),
      {
        type: "rectangle",
        id: "page",
        x: 80,
        y: 90,
        width: 860,
        height: 520,
        backgroundColor: "#fff",
        fillStyle: "solid",
        strokeWidth: 2,
        roughness: 1,
      },
      box("nav", 110, 120, 800, 64, "Logo          Features     Pricing     Sign in", "#e7f5ff"),
      box("hero", 110, 210, 500, 180, "Headline\nA short promise for the product", "#fff3bf"),
      box("cta", 640, 210, 270, 180, "Primary CTA\nStart sketching", "#d3f9d8"),
      box("card1", 110, 420, 250, 150, "Benefit one\nFast local boards", "#ffe3e3"),
      box("card2", 385, 420, 250, 150, "Benefit two\nTemplates included", "#e5dbff"),
      box("card3", 660, 420, 250, 150, "Benefit three\nExport anywhere", "#d0ebff"),
    ])
  }

  return convertToExcalidrawElements([
    title("Mind Map", 80, 28, 32),
    {
      type: "ellipse",
      id: "center",
      x: 390,
      y: 250,
      width: 220,
      height: 120,
      backgroundColor: "#ffec99",
      fillStyle: "hachure",
      strokeWidth: 2,
      roughness: 1,
      label: {
        text: "Sketchpad\nstudio",
        fontFamily: HAND,
        fontSize: 22,
      },
    },
    box("draw", 80, 120, 210, 96, "Draw freely\nshapes & arrows", "#a5d8ff"),
    box("boards", 710, 120, 210, 96, "Many boards\nin this browser", "#b2f2bb"),
    box("templates", 80, 430, 210, 96, "Start from a\ntemplate", "#d0bfff"),
    box("export", 710, 430, 210, 96, "Export PNG,\nSVG, JSON", "#ffc9c9"),
    arrow(290, 168, 120, 110),
    arrow(590, 278, 120, -110),
    arrow(290, 478, 120, -140),
    arrow(590, 338, 120, 140),
  ])
}

export function templateBoardName(templateId: TemplateId): string {
  switch (templateId) {
    case "architecture":
      return "Local-First Web App Architecture"
    case "wireframe":
      return "Product Wireframe"
    case "mindmap":
      return "Mind Map"
    case "blank":
      return "Blank Board"
  }
}
