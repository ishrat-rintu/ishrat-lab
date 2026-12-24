/**
 * Dimensions of the hero assembly, shared by the server-rendered drawing and the
 * 3D scene so the two register exactly. 1 unit = 100 mm, +z towards the viewer.
 *
 * Five 16:10 plates, front to back: interface, API, real-time and events, data,
 * intelligence.
 */
export const PLATE = { halfW: 1.6, halfH: 1, radius: 0.09, chamfer: 0.016 } as const;
export const THICKNESS = [0.14, 0.12, 0.12, 0.12, 0.12] as const;
export const REST_GAP = 0.04;
export const CAMERA_DISTANCE = 14;

/** A rounded rectangle, by its centre. */
export interface Opening {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

export const WINDOWS = {
  main: { x: -0.46, y: 0.22, w: 1.72, h: 1, r: 0.06 },
  side: { x: 0.98, y: 0.22, w: 0.68, h: 1, r: 0.06 },
  strip: { x: -0.46, y: -0.58, w: 1.72, h: 0.34, r: 0.05 },
} satisfies Record<string, Opening>;

/** Windows cut through each plate: each one looks a layer deeper. */
export const CUTS: readonly (readonly (keyof typeof WINDOWS)[])[] = [
  ["main", "side", "strip"],
  ["side", "strip"],
  ["strip"],
  [],
  [],
];

export const DIAL = { x: 0.98, y: -0.58, r: 0.17 };

/** Where the request travels, front to back: clear of every mechanism. */
export const CONDUIT = { x: 0.3, y: -0.2, r: 0.05 };

export const SCREWS: readonly (readonly [number, number])[] = [
  [-1.46, 0.86],
  [1.46, 0.86],
  [-1.46, -0.86],
  [1.46, -0.86],
];

/** API layer: sockets, joined column by column. */
export const SOCKET_X = [-1.14, -0.8, -0.46, -0.12, 0.22];
export const SOCKET_Y = [0.5, 0.22, -0.06];

/** Events layer: three queue channels, four pucks in each. */
export const CHANNELS = [0.5, 0.22, -0.06];
export const PUCKS: readonly (readonly [number, number])[] = [
  [-1.16, 0], [-0.62, 0], [0.18, 0], [0.94, 0],
  [-0.92, 1], [-0.1, 1], [0.42, 1], [1.14, 1],
  [-1.2, 2], [-0.44, 2], [0.3, 2], [0.7, 2],
];

/** Data layer: a pin array, 14 by 8. */
export const DATA_PINS: readonly (readonly [number, number])[] = Array.from(
  { length: 14 * 8 },
  (_, index) => [-1.3 + (index % 14) * 0.2, 0.7 - Math.floor(index / 14) * 0.2] as const,
);

/** Intelligence layer: an etched node lattice. */
export const NODES: readonly (readonly [number, number])[] = [
  [-1.05, 0.54], [-1.05, 0.18], [-1.05, -0.18], [-1.05, -0.54],
  [-0.2, 0.66], [-0.2, 0.33], [-0.2, 0], [-0.2, -0.33], [-0.2, -0.66],
  [0.65, 0.36], [0.65, 0], [0.65, -0.36],
  [1.22, 0],
];

export const LINKS: readonly (readonly [number, number])[] = [
  [0, 4], [0, 5], [1, 4], [1, 6], [2, 6], [2, 7], [3, 7], [3, 8], [1, 5], [2, 8],
  [4, 9], [5, 9], [5, 10], [6, 9], [6, 11], [7, 10], [8, 11], [4, 10], [8, 10],
  [9, 12], [10, 12], [11, 12],
];

export type Segment = readonly [number, number, number, number];

/** Removes [from, to] from a list of intervals. */
const cut = (intervals: [number, number][], from: number, to: number) =>
  intervals.flatMap(([a, b]): [number, number][] => {
    if (to <= a || from >= b) return [[a, b]];
    const rest: [number, number][] = [];
    if (from > a) rest.push([a, from]);
    if (to < b) rest.push([to, b]);
    return rest;
  });

/** The layout grid scribed on the front plate, broken around windows and dial. */
export function gridSegments(): Segment[] {
  const segments: Segment[] = [];
  const openings = Object.values(WINDOWS);
  const reach = DIAL.r + 0.035;

  for (let column = 0; column <= 12; column++) {
    const x = -1.32 + column * 0.22;
    let spans: [number, number][] = [[-0.92, 0.92]];
    for (const o of openings) {
      if (Math.abs(x - o.x) < o.w / 2 - 0.001) spans = cut(spans, o.y - o.h / 2, o.y + o.h / 2);
    }
    const dx = Math.abs(x - DIAL.x);
    if (dx < reach) {
      const dy = Math.sqrt(reach * reach - dx * dx);
      spans = cut(spans, DIAL.y - dy, DIAL.y + dy);
    }
    spans.forEach(([a, b]) => segments.push([x, a, x, b]));
  }

  for (const y of [0.72, -0.28, -0.41, -0.75]) {
    let spans: [number, number][] = [[-1.52, 1.52]];
    for (const o of openings) {
      if (Math.abs(y - o.y) < o.h / 2 - 0.001) spans = cut(spans, o.x - o.w / 2, o.x + o.w / 2);
    }
    const dy = Math.abs(y - DIAL.y);
    if (dy < reach) {
      const dx = Math.sqrt(reach * reach - dy * dy);
      spans = cut(spans, DIAL.x - dx, DIAL.x + dx);
    }
    spans.forEach(([a, b]) => segments.push([a, y, b, y]));
  }
  return segments;
}

/** Front face of each plate along z, for the given gaps, centred on the origin. */
export function frontFaces(gaps: readonly number[]) {
  const depth =
    THICKNESS.reduce((sum, t) => sum + t, 0) + gaps.reduce((sum, g) => sum + g, 0);
  let z = depth / 2;
  return THICKNESS.map((thickness, index) => {
    const front = z;
    z -= thickness + (gaps[index] ?? 0);
    return front;
  });
}
