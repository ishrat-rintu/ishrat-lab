/*
 * Where the words are, as a small soft texture the materials read, so the space
 * steps back behind anything to be read and keeps its depth everywhere else.
 */
import { WORD_STRIDE } from "./journey";

/** The texture covers the canvas, whatever its shape, with this many cells a side. */
export const MASK_SIZE = 96;

/** Margin kept fully clear around a box, and how far the edge then fades, in CSS pixels. */
const PAD = 6;
const FEATHER = 22;

export function createQuietMask() {
  const data = new Uint8Array(MASK_SIZE * MASK_SIZE);
  let cells = new Float32Array(MASK_SIZE * MASK_SIZE);
  let spare = new Float32Array(MASK_SIZE * MASK_SIZE);

  /** A running box blur along rows (step 1) or columns (step MASK_SIZE). */
  const blur = (radius: number, step: number, across: number) => {
    const weight = 1 / (2 * radius + 1);
    for (let line = 0; line < MASK_SIZE; line++) {
      const start = line * across;
      const at = (i: number) => cells[start + Math.min(MASK_SIZE - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += at(i);
      for (let i = 0; i < MASK_SIZE; i++) {
        spare[start + i * step] = sum * weight;
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
    [cells, spare] = [spare, cells];
  };

  return {
    data,
    /** Redraws from WorldPose.words for a canvas of this size. */
    draw(words: readonly number[], width: number, height: number) {
      const cellW = width / MASK_SIZE;
      const cellH = height / MASK_SIZE;
      const span = (from: number, to: number, cell: number) =>
        [Math.max(0, Math.floor(from / cell)), Math.min(MASK_SIZE, Math.ceil(to / cell))] as const;
      const radiusX = Math.max(1, Math.round(FEATHER / cellW));
      const radiusY = Math.max(1, Math.round(FEATHER / cellH));
      // Blurring eats into a box from its edges: fill that much further out first.
      const padX = PAD + radiusX * cellW;
      const padY = PAD + radiusY * cellH;

      cells.fill(0);
      for (let i = 0; i < words.length; i += WORD_STRIDE) {
        const [x, y, w, h, strength] = words.slice(i, i + WORD_STRIDE);
        const [left, right] = span(x - padX, x + w + padX, cellW);
        // Texture rows count up from the bottom of the canvas.
        const [bottom, top] = span(height - (y + h) - padY, height - y + padY, cellH);
        for (let row = bottom; row < top; row++) {
          for (let column = left; column < right; column++) {
            const cell = row * MASK_SIZE + column;
            cells[cell] = Math.max(cells[cell], strength);
          }
        }
      }
      blur(radiusX, 1, MASK_SIZE);
      blur(radiusY, MASK_SIZE, 1);
      for (let i = 0; i < data.length; i++) data[i] = Math.round(cells[i] * 255);
    },
  };
}
