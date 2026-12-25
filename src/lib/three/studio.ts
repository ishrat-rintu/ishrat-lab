/*
 * A procedural photo studio and two metal textures. Metal is only as good as what
 * it reflects, so the room is mostly dark with a few hard-edged bright panels.
 * Nothing is downloaded.
 */
import {
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  type WebGLRenderer,
} from "three";

/** Seeded, so every visit draws the same grain. */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A square 2D drawing surface, on the page or inside a worker. */
export function makeCanvas(size: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof document === "undefined") return new OffscreenCanvas(size, size);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return canvas;
}

function canvasTexture(size: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = makeCanvas(size);
  const context = canvas.getContext("2d") as CanvasRenderingContext2D | null;
  if (context) paint(context);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Horizontal brush grain, used as a roughness map. */
export function brushedTexture(size: number) {
  const next = random(11);
  return canvasTexture(size, (context) => {
    context.fillStyle = "rgb(208,208,208)";
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < size * 2.6; i++) {
      const y = Math.floor(next() * size);
      const x = next() * size;
      const length = 60 + next() * size * 0.55;
      const grey = Math.round(150 + next() * 105);
      context.fillStyle = `rgba(${grey},${grey},${grey},${0.06 + next() * 0.14})`;
      context.fillRect(x, y, length, 1);
      context.fillRect(x - size, y, length, 1);
    }
  });
}

/** Fine per-pixel noise: a bead-blasted surface. */
export function blastedTexture(size: number) {
  const next = random(23);
  return canvasTexture(size, (context) => {
    const image = context.createImageData(size, size);
    for (let i = 0; i < image.data.length; i += 4) {
      const grey = 200 + Math.floor(next() * 56);
      image.data[i] = image.data[i + 1] = image.data[i + 2] = grey;
      image.data[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  });
}

// width, height, x, y, z, colour, brightness
const PANELS = [
  [8, 5, -4, 8, 4, "#fff6ea", 3.6],
  [1.1, 9, 8, 2, 1, "#eef3ff", 6],
  [1, 8, -7, 3, -6, "#cfd8ff", 4.2],
  [10, 1.2, 0, 6, -8, "#ffffff", 2.4],
  [6, 3, 3, 1.5, 9, "#c9cdd3", 0.75],
  // A soft front fill, and a softbox where the front faces look once orbited.
  [8, 6, -0.5, 0.5, 11, "#d8dce2", 0.45],
  [5, 6, -7, -2, 5.5, "#dfe4ee", 0.9],
  [14, 14, 0, -6, 0, "#262a33", 0.6],
  [0.35, 7, -1.5, 7, -1, "#ffffff", 3],
  [0.35, 7, 0, 7, -1, "#ffffff", 3],
  [0.35, 7, 1.5, 7, -1, "#ffffff", 3],
] as const;

/** Renders the studio into an environment map. Rebuild after a lost context. */
export function createStudioEnvironment(renderer: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color("#0c0d10");
  const plane = new PlaneGeometry(1, 1);
  const materials: MeshBasicMaterial[] = [];

  for (const [w, h, x, y, z, colour, strength] of PANELS) {
    const material = new MeshBasicMaterial({
      color: new Color(colour).multiplyScalar(strength),
      side: DoubleSide,
    });
    materials.push(material);
    const panel = new Mesh(plane, material);
    panel.scale.set(w, h, 1);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.02, 0.1, 50);
  generator.dispose();
  plane.dispose();
  materials.forEach((material) => material.dispose());

  return target;
}
