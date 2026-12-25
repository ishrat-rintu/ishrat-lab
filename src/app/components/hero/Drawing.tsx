import {
  FRAME,
  FRAME_CORNERS,
  FRAME_Z,
  REST_VIEW,
  SIDE_VIEW,
  flow,
  laneLines,
  projector,
  type Vec3,
  type View,
} from "../world/geometry";

/*
 * The same space as the 3D scene, drawn from the same numbers. Server only: it is
 * the first paint, the no-WebGL view and the reduced-motion view, and costs the
 * browser no JavaScript.
 */

const SCALE = 1000;
const INK = "#e9eae6";
const BLUE = "#8f9dff";
const round = (value: number) => Math.round(value * 10) / 10;

function camera(view: View) {
  const project = projector(view);
  const corners = FRAME_CORNERS.map(project);
  const xs = corners.map((c) => c.u * SCALE);
  const ys = corners.map((c) => -c.v * SCALE);
  return {
    point: (p: Vec3) => {
      const { u, v } = project(p);
      return `${round(u * SCALE)} ${round(-v * SCALE)}`;
    },
    /** Around the frames: the box the 3D scene fits them into too. */
    box: {
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    },
  };
}

type Point = (p: Vec3) => string;

const quad = (point: Point, halfW: number, halfH: number, z: number) =>
  `M${[
    [-halfW, halfH],
    [halfW, halfH],
    [halfW, -halfH],
    [-halfW, -halfH],
  ]
    .map(([x, y]) => point([x, y, z]))
    .join("L")}Z`;

/** One frame: its far face, its near face and the slot of light under its head. */
function Frame({ point, z }: { point: Point; z: number }) {
  const { halfW, halfH, beam, depth } = FRAME;
  const face = (at: number) => quad(point, halfW + beam, halfH + beam, at) + quad(point, halfW, halfH, at);
  const slot = [-1, 1].map((side) => point([side * halfW * 0.72, halfH - 0.02, z + depth / 2 - 0.05]));
  return (
    <g>
      <path d={face(z - depth / 2)} fill="#1b1e23" fillRule="evenodd" strokeOpacity="0.2" />
      <path d={face(z + depth / 2)} fill="#2b2f36" fillRule="evenodd" strokeOpacity="0.5" />
      <path d={`M${slot.join("L")}`} strokeOpacity="0.85" strokeWidth="1.5" />
    </g>
  );
}

/** Depths to sample between two points along the lanes, far end first. */
const between = (from: number, to: number) => {
  const steps = Math.ceil(Math.abs(to - from) / 0.34);
  return Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
};

/** The stretch of all five lanes between two depths: faint ribbons and their lines. */
function Streams({ point, from, to }: { point: Point; from: number; to: number }) {
  const depths = between(from, to);
  const lines = laneLines(5);
  const run = (lane: number, x: number) => depths.map((z) => point(flow(lane, x, z)));
  return (
    <g>
      {[4, 3, 2, 1, 0].map((lane) => {
        const paths = lines.map((x) => run(lane, x));
        const ribbon = [...paths[0], ...[...paths[paths.length - 1]].reverse()];
        return (
          <g key={lane}>
            <path d={`M${ribbon.join("L")}Z`} fill={BLUE} fillOpacity="0.07" stroke="none" />
            <path d={paths.map((points) => `M${points.join("L")}`).join("")} strokeOpacity="0.26" />
          </g>
        );
      })}
    </g>
  );
}

/** Painted from the back: a stretch of stream, then the frame in front of it. */
function Space({ view }: { view: View }) {
  const { point } = camera(view);
  return (
    <>
      <Streams point={point} from={-22} to={FRAME_Z[4]} />
      {[4, 3, 2, 1, 0].map((i) => (
        <g key={i}>
          <Frame point={point} z={FRAME_Z[i]} />
          <Streams point={point} from={FRAME_Z[i]} to={i ? FRAME_Z[i - 1] : 6.5} />
        </g>
      ))}
    </>
  );
}

const viewBox = (box: { x: number; y: number; w: number; h: number }, pad = 0) =>
  `${round(box.x - pad)} ${round(box.y - pad)} ${round(box.w + pad * 2)} ${round(box.h + pad * 2)}`;

/** The first frame of the hero, seen as the 3D camera first sees it. */
export function RestDrawing({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={viewBox(camera(REST_VIEW).box)}
      preserveAspectRatio="xMidYMid meet"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke={INK}
      strokeWidth="1"
    >
      <Space view={REST_VIEW} />
    </svg>
  );
}

/** The whole system from the side, for people who get no motion or no WebGL. */
export function SystemDrawing({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={viewBox(camera(SIDE_VIEW).box, 30)}
      role="img"
      aria-label="Drawing of five frames in a row, one per layer: interface, API, real-time and events, data and intelligence. A tangle of lines enters the first and each frame leaves one of them in order."
      fill="none"
      stroke={INK}
      strokeWidth="1"
    >
      <Space view={SIDE_VIEW} />
    </svg>
  );
}

/** The five frames alone, small: the mark in the footer. */
export function MarkDrawing({ className }: { className?: string }) {
  const { point, box } = camera(REST_VIEW);
  return (
    <svg
      className={className}
      viewBox={viewBox(box)}
      overflow="visible"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke={INK}
      strokeWidth="1"
    >
      {[4, 3, 2, 1, 0].map((i) => (
        <Frame key={i} point={point} z={FRAME_Z[i]} />
      ))}
    </svg>
  );
}
