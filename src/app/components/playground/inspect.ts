/**
 * A toy inspection pipeline on a synthetic part: render grayscale, threshold,
 * group dark pixels, then compare each group with what the design expects.
 */
export const WIDTH = 480;
export const HEIGHT = 300;

const PLATE = { left: 60, top: 40, right: 420, bottom: 260, radius: 18 };
export const HOLES = [
  { x: 96, y: 76 },
  { x: 384, y: 76 },
  { x: 96, y: 224 },
  { x: 384, y: 224 },
];
export const HOLE_RADIUS = 11;
/** Smaller groups than this are sensor noise. */
const MIN_AREA = 14;

/** Repeatable random numbers, so "part 3" is always the same part. */
function generator(seed: number) {
  let state = seed * 2654435761;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Flaw = { x1: number; y1: number; x2: number; y2: number; radius: number; shade: number };

const toSegment = (x: number, y: number, f: Flaw) => {
  const dx = f.x2 - f.x1;
  const dy = f.y2 - f.y1;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((x - f.x1) * dx + (y - f.y1) * dy) / length)) : 0;
  return Math.hypot(x - f.x1 - t * dx, y - f.y1 - t * dy);
};

const onPlate = (x: number, y: number, inset: number) => {
  const { left, top, right, bottom, radius } = PLATE;
  const r = Math.max(radius - inset, 0);
  const dx = Math.max(left + inset + r - x, 0, x - (right - inset - r));
  const dy = Math.max(top + inset + r - y, 0, y - (bottom - inset - r));
  return x >= left + inset && x <= right - inset && y >= top + inset && y <= bottom - inset && Math.hypot(dx, dy) <= r;
};

export function makePart(seed: number) {
  const next = generator(seed);
  const count = seed === 1 ? 2 : Math.floor(next() * 4);
  const flaws: Flaw[] = [];
  while (flaws.length < count) {
    const x = 130 + next() * 220;
    const y = 90 + next() * 120;
    const scratch = next() < 0.5;
    const angle = next() * Math.PI;
    const length = scratch ? 24 + next() * 40 : 0;
    flaws.push({
      x1: x,
      y1: y,
      x2: x + Math.cos(angle) * length,
      y2: y + Math.sin(angle) * length,
      radius: scratch ? 1.6 : 4 + next() * 4,
      shade: scratch ? 88 : 56,
    });
  }

  const pixels = new Uint8ClampedArray(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      let value = 30;
      if (onPlate(x, y, 0)) {
        value = 150 + (x / WIDTH) * 34 - (y / HEIGHT) * 14;
        for (const hole of HOLES) if (Math.hypot(x - hole.x, y - hole.y) <= HOLE_RADIUS) value = 30;
        for (const flaw of flaws) if (toSegment(x, y, flaw) <= flaw.radius) value = flaw.shade;
      }
      pixels[y * WIDTH + x] = value + (next() - 0.5) * 24;
    }
  }
  return pixels;
}

export type Region = { left: number; top: number; right: number; bottom: number; hole: boolean };

export function inspect(pixels: Uint8ClampedArray, threshold: number) {
  const dark = new Uint8Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++)
      // Only the plate is inspected, a few pixels in from its edge.
      if (onPlate(x, y, 4) && pixels[y * WIDTH + x] < threshold) dark[y * WIDTH + x] = 1;

  const seen = new Uint8Array(WIDTH * HEIGHT);
  const regions: Region[] = [];
  for (let start = 0; start < dark.length; start++) {
    if (!dark[start] || seen[start]) continue;
    const stack = [start];
    seen[start] = 1;
    let area = 0;
    let sumX = 0;
    let sumY = 0;
    let left = WIDTH;
    let right = 0;
    let top = HEIGHT;
    let bottom = 0;
    while (stack.length) {
      const index = stack.pop()!;
      const x = index % WIDTH;
      const y = (index - x) / WIDTH;
      area++;
      sumX += x;
      sumY += y;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      // Diagonal neighbours count, so a thin scratch stays in one piece.
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const other = index + dy * WIDTH + dx;
          if (dark[other] && !seen[other]) {
            seen[other] = 1;
            stack.push(other);
          }
        }
    }
    if (area < MIN_AREA) continue;
    const expected = Math.PI * HOLE_RADIUS * HOLE_RADIUS;
    const hole =
      area > expected * 0.6 &&
      area < expected * 1.5 &&
      HOLES.some((h) => Math.hypot(sumX / area - h.x, sumY / area - h.y) < 6);
    regions.push({ left, top, right, bottom, hole });
  }
  return { dark, regions };
}
