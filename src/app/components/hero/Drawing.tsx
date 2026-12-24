import {
  CAMERA_DISTANCE as D,
  CHANNELS,
  CUTS,
  DATA_PINS,
  DIAL,
  LINKS,
  NODES,
  PLATE,
  PUCKS,
  REST_GAP,
  SCREWS,
  SOCKET_X,
  SOCKET_Y,
  THICKNESS,
  WINDOWS,
  frontFaces,
  gridSegments,
  type Opening,
} from "./spec";

/*
 * The assembly drawn from the same constants as the 3D scene. Server only: it is
 * the first paint, the no-WebGL view and the reduced-motion view, and costs the
 * browser no JavaScript.
 */

const WHOLE: Opening = { x: 0, y: 0, w: PLATE.halfW * 2, h: PLATE.halfH * 2, r: PLATE.radius };
const INK = "#e9eae6";
const round = (value: number) => Math.round(value * 10) / 10;

/* ---------------------------------------------------------------- elevation */

const restFaces = frontFaces([REST_GAP, REST_GAP, REST_GAP, REST_GAP]);
/** Perspective scale at depth z, in SVG units per world unit. */
const scaleAt = (z: number) => (1000 * D) / (D - z);

function openingPath(o: Opening, s: number) {
  const x = round((o.x - o.w / 2) * s);
  const y = round((-o.y - o.h / 2) * s);
  const w = round(o.w * s);
  const h = round(o.h * s);
  const r = round(o.r * s);
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

const plateFace = (layer: number, s: number) =>
  [openingPath(WHOLE, s), ...CUTS[layer].map((name) => openingPath(WINDOWS[name], s))].join("");

const circle = (x: number, y: number, r: number, s: number, key: string) => (
  <circle key={key} cx={round(x * s)} cy={round(-y * s)} r={round(r * s)} />
);

const line = (x1: number, y1: number, x2: number, y2: number, s: number, key: string) => (
  <line key={key} x1={round(x1 * s)} y1={round(-y1 * s)} x2={round(x2 * s)} y2={round(-y2 * s)} />
);

/** Front elevation: a layout-blue blank with its scribe lines. */
export function RestDrawing({ className }: { className?: string }) {
  const [front, api, events, data] = restFaces.map(scaleAt);
  const w = round(PLATE.halfW * 2 * front);
  const h = round(PLATE.halfH * 2 * front);

  return (
    <svg
      className={className}
      viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}
      preserveAspectRatio="xMidYMid meet"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke={INK}
      strokeWidth="1"
    >
      <g>
        <path d={openingPath(WHOLE, data)} fill="#101a5e" stroke="none" />
        <g strokeOpacity="0.4">{DATA_PINS.map(([x, y], i) => circle(x, y, 0.042, data, `d${i}`))}</g>

        <path d={plateFace(2, events)} fill="#16227b" fillRule="evenodd" strokeOpacity="0.35" />
        <g strokeOpacity="0.45">
          {CHANNELS.flatMap((y, i) => [
            line(-1.34, y + 0.085, 1.34, y + 0.085, events, `ca${i}`),
            line(-1.34, y - 0.085, 1.34, y - 0.085, events, `cb${i}`),
          ])}
          {PUCKS.map(([x, channel], i) => circle(x, CHANNELS[channel], 0.07, events, `p${i}`))}
        </g>

        <path d={plateFace(1, api)} fill="#1c2b97" fillRule="evenodd" strokeOpacity="0.35" />
        <g strokeOpacity="0.55">
          {SOCKET_X.map((x, i) => line(x, SOCKET_Y[0], x, SOCKET_Y[SOCKET_Y.length - 1], api, `b${i}`))}
          {SOCKET_X.flatMap((x) =>
            SOCKET_Y.flatMap((y) => [
              circle(x, y, 0.075, api, `so${x}${y}`),
              circle(x, y, 0.04, api, `si${x}${y}`),
            ]),
          )}
        </g>

        <path d={plateFace(0, front)} fill="#2436c7" fillRule="evenodd" strokeOpacity="0.9" />
        <g strokeOpacity="0.42">
          {gridSegments().map(([x1, y1, x2, y2], i) => line(x1, y1, x2, y2, front, `g${i}`))}
        </g>
        <g strokeOpacity="0.85">
          {SCREWS.flatMap(([x, y]) => [
            circle(x, y, 0.05, front, `sc${x}${y}`),
            <polygon
              key={`hx${x}${y}`}
              points={Array.from({ length: 6 }, (_, k) => {
                const a = (k * Math.PI) / 3 + 0.3;
                return `${round((x + Math.cos(a) * 0.022) * front)},${round(-(y + Math.sin(a) * 0.022) * front)}`;
              }).join(" ")}
            />,
          ])}
          {circle(DIAL.x, DIAL.y, DIAL.r, front, "dial")}
          {circle(DIAL.x, DIAL.y, DIAL.r * 0.72, front, "dial-face")}
          {Array.from({ length: 36 }, (_, k) => {
            const a = (k * Math.PI) / 18;
            return line(
              DIAL.x + Math.cos(a) * DIAL.r * 0.84,
              DIAL.y + Math.sin(a) * DIAL.r * 0.84,
              DIAL.x + Math.cos(a) * DIAL.r,
              DIAL.y + Math.sin(a) * DIAL.r,
              front,
              `k${k}`,
            );
          })}
          {circle(DIAL.x, DIAL.y + DIAL.r * 0.5, 0.018, front, "dial-dot")}
        </g>

        {/* Dimension lines, drawn outside the part. No values are invented for them. */}
        <g strokeOpacity="0.35">
          {line(-PLATE.halfW, 1.13, PLATE.halfW, 1.13, front, "dim-t")}
          {line(-PLATE.halfW, 1.07, -PLATE.halfW, 1.19, front, "dim-t1")}
          {line(PLATE.halfW, 1.07, PLATE.halfW, 1.19, front, "dim-t2")}
          {line(-1.73, -PLATE.halfH, -1.73, PLATE.halfH, front, "dim-l")}
          {line(-1.79, PLATE.halfH, -1.67, PLATE.halfH, front, "dim-l1")}
          {line(-1.79, -PLATE.halfH, -1.67, -PLATE.halfH, front, "dim-l2")}
        </g>
      </g>
    </svg>
  );
}

/* ----------------------------------------------------------------- exploded */

type Point = [number, number];

const AZIMUTH = (50 * Math.PI) / 180;
const ELEVATION = (18 * Math.PI) / 180;
const EXPLODED_GAP = 1.02;

const camera = {
  x: D * Math.sin(AZIMUTH) * Math.cos(ELEVATION),
  y: D * Math.sin(ELEVATION),
  z: D * Math.cos(AZIMUTH) * Math.cos(ELEVATION),
};
const forward = [-camera.x / D, -camera.y / D, -camera.z / D];
const right = [Math.cos(AZIMUTH), 0, -Math.sin(AZIMUTH)];
const up = [
  right[1] * forward[2] - right[2] * forward[1],
  right[2] * forward[0] - right[0] * forward[2],
  right[0] * forward[1] - right[1] * forward[0],
];

function project(x: number, y: number, z: number): Point {
  const d = [x - camera.x, y - camera.y, z - camera.z];
  const dot = (v: number[]) => v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
  const depth = dot(forward);
  return [round((dot(right) / depth) * D * 1000), round((-dot(up) / depth) * D * 1000)];
}

function outline(o: Opening, z: number): Point[] {
  const corners: [number, number, number][] = [
    [o.x + o.w / 2 - o.r, o.y + o.h / 2 - o.r, 0],
    [o.x - o.w / 2 + o.r, o.y + o.h / 2 - o.r, Math.PI / 2],
    [o.x - o.w / 2 + o.r, o.y - o.h / 2 + o.r, Math.PI],
    [o.x + o.w / 2 - o.r, o.y - o.h / 2 + o.r, Math.PI * 1.5],
  ];
  return corners.flatMap(([cx, cy, start]) =>
    Array.from({ length: 4 }, (_, k) => {
      const a = start + (k / 3) * (Math.PI / 2);
      return project(cx + Math.cos(a) * o.r, cy + Math.sin(a) * o.r, z);
    }),
  );
}

/** Convex hull: the silhouette of a plate is the hull of its two faces. */
function hull(points: Point[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Point[]) => {
    const chain: Point[] = [];
    for (const point of list) {
      while (chain.length > 1 && cross(chain[chain.length - 2], chain[chain.length - 1], point) <= 0) {
        chain.pop();
      }
      chain.push(point);
    }
    chain.pop();
    return chain;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

const path = (points: Point[]) => `M${points.map((p) => p.join(" ")).join("L")}Z`;
const ring = (x: number, y: number, z: number, r: number) =>
  path(
    Array.from({ length: 12 }, (_, k) => {
      const a = (k * Math.PI) / 6;
      return project(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
    }),
  );
const stroke = (x1: number, y1: number, x2: number, y2: number, z: number) =>
  `M${project(x1, y1, z).join(" ")}L${project(x2, y2, z).join(" ")}`;

function features(layer: number, z: number) {
  switch (layer) {
    case 0:
      return [
        ...gridSegments().map(([x1, y1, x2, y2]) => stroke(x1, y1, x2, y2, z)),
        ...SCREWS.map(([x, y]) => ring(x, y, z, 0.05)),
        ring(DIAL.x, DIAL.y, z, DIAL.r),
        ring(DIAL.x, DIAL.y, z, DIAL.r * 0.72),
      ].join("");
    case 1:
      return [
        ...SOCKET_X.map((x) => stroke(x, SOCKET_Y[0], x, SOCKET_Y[SOCKET_Y.length - 1], z)),
        ...SOCKET_X.flatMap((x) => SOCKET_Y.map((y) => ring(x, y, z, 0.075))),
      ].join("");
    case 2:
      return [
        ...CHANNELS.flatMap((y) => [
          stroke(-1.34, y + 0.085, 1.34, y + 0.085, z),
          stroke(-1.34, y - 0.085, 1.34, y - 0.085, z),
        ]),
        ...PUCKS.map(([x, channel]) => ring(x, CHANNELS[channel], z, 0.07)),
      ].join("");
    case 3:
      return DATA_PINS.map(([x, y]) => ring(x, y, z, 0.045)).join("");
    default:
      return [
        ...LINKS.map(([a, b]) => stroke(...NODES[a], ...NODES[b], z)),
        ...NODES.map(([x, y]) => ring(x, y, z, 0.06)),
      ].join("");
  }
}

/** The same assembly pulled apart, for people who get no motion or no WebGL. */
export function ExplodedDrawing({ className }: { className?: string }) {
  const faces = frontFaces([EXPLODED_GAP, EXPLODED_GAP, EXPLODED_GAP, EXPLODED_GAP]);
  const all = faces.flatMap((z, i) => [...outline(WHOLE, z), ...outline(WHOLE, z - THICKNESS[i])]);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const minX = Math.min(...xs) - 20;
  const minY = Math.min(...ys) - 20;

  return (
    <svg
      className={className}
      viewBox={`${round(minX)} ${round(minY)} ${round(Math.max(...xs) - minX + 20)} ${round(Math.max(...ys) - minY + 20)}`}
      role="img"
      aria-label="Drawing of a machined assembly pulled apart into five plates: interface, API, real-time and events, data and intelligence"
      fill="none"
      stroke={INK}
      strokeWidth="1"
    >
      {faces
        .map((z, layer) => {
          const cuts = CUTS[layer].map((name) => path(outline(WINDOWS[name], z))).join("");
          return (
            <g key={layer}>
              <path
                d={path(hull([...outline(WHOLE, z), ...outline(WHOLE, z - THICKNESS[layer])]))}
                fill="#15181c"
                strokeOpacity="0.35"
              />
              <path
                d={path(outline(WHOLE, z)) + cuts}
                fill="#1d2127"
                fillRule="evenodd"
                strokeOpacity="0.7"
              />
              <path d={features(layer, z)} strokeOpacity="0.4" />
            </g>
          );
        })
        .reverse()}
    </svg>
  );
}
