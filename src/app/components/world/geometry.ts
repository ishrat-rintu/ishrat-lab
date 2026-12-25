/*
 * The one space the page moves through, shared by the server-rendered drawings
 * and the 3D scene so the two register exactly. Five screen-shaped frames recede
 * into depth, one per layer, front to back. Five lanes of flow pass through them:
 * lane k arrives tangled and leaves frame k in order. Past the last frame the
 * lanes run on, through a doorway at each section of the page.
 * +y is up, +z is towards the viewer.
 */

export type Vec3 = readonly [number, number, number];

export interface View {
  position: Vec3;
  target: Vec3;
}

/** The opening is 16:10; the beam around it has its own depth. */
export const FRAME = { halfW: 2.4, halfH: 1.5, beam: 0.13, depth: 0.22 } as const;
export const FRAME_Z = [0, -3.6, -7.2, -10.8, -14.4] as const;
export const LANE_Y = [1, 0.5, 0, -0.5, -1] as const;
export const LANE_HALF_W = 1.85;
export const FLOW_Z = { near: 6.5, far: -68 } as const;
export const FLOOR_Y = -(FRAME.halfH + FRAME.beam) - 0.01;
/** The line along the floor that the request travels. */
export const REQUEST_X = -1.2;

/**
 * Doorways past the layers: one at each section boundary and a last one the page
 * comes to rest in front of. Each stands on the floor, and its proportion
 * announces the room behind it.
 */
export const DOORS = [
  { z: -21, halfW: 3, halfH: 1.55 }, // into Work: wider
  { z: -27, halfW: 2.1, halfH: 2.15 }, // into Expertise: taller
  { z: -33, halfW: 3.2, halfH: 1.4 }, // into Systems: broad and low
  { z: -39, halfW: 1.8, halfH: 1.9 }, // into Record: narrow
  { z: -45, halfW: 2.7, halfH: 1.75 }, // into Playground
  { z: -51, halfW: 2.3, halfH: 1.55 }, // into Contact
  { z: -60, halfW: 2.9, halfH: 1.8 }, // the last one
] as const;

/** Per lane: the four phases that give each one its own way of being tangled. */
export const PHASES = [
  [0.4, 2.9, 5.1, 1.7],
  [2.2, 4.8, 1.3, 3.9],
  [4.1, 0.9, 3, 5.6],
  [5.7, 3.4, 0.2, 2.4],
  [1.5, 5.9, 4.4, 0.8],
] as const;

/*
 * Where each view looks from; the drawings and the scene share these. From the
 * right-hand side, depth reads left to right: tangled in, ordered out.
 */
export const REST_VIEW: View = { position: [7.2, 2.7, 8.6], target: [-0.35, -0.25, -5.2] };
/** The whole system, after the walk: from the side, or from above on upright screens. */
export const SIDE_VIEW: View = { position: [15, 4.2, -2.5], target: [0, -0.3, -6.5] };
export const TOP_VIEW: View = { position: [0, 13, 9], target: [0, -1, -8] };
export const FRONT_VIEW: View = { position: [0, 0, 7.5], target: [0, 0, -7] };

export const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Scroll progress at which the walk reads each frame. */
export const STATIONS = [0.21, 0.32, 0.43, 0.54, 0.65] as const;

/** Where the walk is, in frames: 0 at the first, 4 at the last, easing between. */
export function walkAt(progress: number) {
  const last = STATIONS.length - 1;
  if (progress <= STATIONS[0]) return 0;
  if (progress >= STATIONS[last]) return last;
  const from = STATIONS.findIndex((station) => progress < station) - 1;
  const span = STATIONS[from + 1] - STATIONS[from];
  return from + smooth(0.12, 0.88, (progress - STATIONS[from]) / span);
}

/** The layer the walk is reading, or -1 before and after it. */
export const layerAt = (progress: number) => (progress < 0.15 || progress > 0.7 ? -1 : Math.round(walkAt(progress)));

/** How far the sheet that becomes About has come forward, 0 to 1. */
export const riseAt = (progress: number) => smooth(0.83, 0.965, progress);

/** 0 while a lane is still tangled, 1 once its own frame has put it in order. */
export const orderAt = (lane: number, z: number) => 1 - smooth(FRAME_Z[lane] - 1.4, FRAME_Z[lane] + 1.2, z);

/**
 * Where the line at `x` of a lane is, at depth `z` and time `t`. The scene's
 * vertex shader (shaders.ts) repeats this arithmetic: change both together.
 */
export function flow(lane: number, x: number, z: number, t = 0): Vec3 {
  const [p1, p2, p3, p4] = PHASES[lane];
  const front = smooth(0.4, 4, z);
  const loose = 1 - orderAt(lane, z);
  const dx =
    (0.42 + 1.1 * front) *
    (0.62 * Math.sin(z * 0.9 + p1 + x * 0.9 + t * 0.35) + 0.38 * Math.sin(z * 2.1 + p2 - x * 0.7 - t * 0.5));
  const dy =
    (0.36 + 0.7 * front) *
    (0.62 * Math.sin(z * 1.15 + p3 + x * 1.1 - t * 0.4) + 0.38 * Math.sin(z * 2.45 + p4 - x * 0.5 + t * 0.3));
  // Nearer than the first frame, everything sweeps in from the left.
  const sweep = -2.6 * smooth(0.5, 6.5, z);
  return [x + loose * (dx + sweep), LANE_Y[lane] + loose * dy, z];
}

/** `count` line positions across a lane. */
export const laneLines = (count: number) =>
  Array.from({ length: count }, (_, i) => -LANE_HALF_W + (2 * LANE_HALF_W * i) / (count - 1));

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};

/** The same perspective a three.js camera at this view would give. */
export function projector({ position, target }: View) {
  const forward = unit(minus(target, position));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  return (point: Vec3) => {
    const d = minus(point, position);
    const depth = dot(d, forward);
    return { u: dot(d, right) / depth, v: dot(d, up) / depth, depth };
  };
}

/** The outer corners of a frame at depth `z`. */
export const cornersAt = (z: number): Vec3[] =>
  [-1, 1].flatMap((sx) =>
    [-1, 1].flatMap((sy) =>
      [-1, 1].map(
        (sz): Vec3 => [sx * (FRAME.halfW + FRAME.beam), sy * (FRAME.halfH + FRAME.beam), z + (sz * FRAME.depth) / 2],
      ),
    ),
  );

/** The outer corners of every layer frame: what a view is fitted around. */
export const FRAME_CORNERS: readonly Vec3[] = FRAME_Z.flatMap(cornersAt);
