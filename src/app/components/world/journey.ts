/*
 * Where the camera is and how the space is arranged, as pure functions of how far
 * the page has been scrolled. The hero walks through the five frames; after it,
 * every section of the page is a room further in.
 */
import {
  FRAME_CORNERS,
  FRONT_VIEW,
  REST_VIEW,
  SIDE_VIEW,
  TOP_VIEW,
  cornersAt,
  projector,
  smooth,
  walkAt,
  type Vec3,
  type View,
} from "./geometry";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The canvas, and where the hero's drawing sits on it, in CSS pixels. */
export interface WorldLayout {
  width: number;
  height: number;
  /** Device pixel ratio of the screen. */
  dpr: number;
  rest: Box;
}

/** A surface of the page showing behind the space: 0 graphite, 1 paper, 2 blue. */
export type Ground = 0 | 1 | 2;

/** Where the page is, as the scene needs to know it. */
export interface WorldPose {
  /** Progress through the pinned hero, 0 to 1. */
  hero: number;
  /** 0 in the hero, then 1 for About up to 7 for Contact, easing between. */
  room: number;
  /** How far through the rooms' content, 0 to 7: the steady drift inwards. */
  drift: number;
  /** 0 until the footer arrives, 1 once it has. */
  footer: number;
  /** Top, bottom and ground of the surfaces on screen, from the top, in CSS pixels. */
  bands: [number, number, Ground][];
  /** The hand-off sheet as left, top, right, bottom; null while it is away. */
  sheet: [number, number, number, number] | null;
  /**
   * Where there is something to read, so the space can step back behind it:
   * left, top, width, height and strength, repeated, in CSS pixels.
   */
  words: number[];
}

/** Numbers per box in WorldPose.words. */
export const WORD_STRIDE = 5;

export const START: WorldPose = { hero: 0, room: 0, drift: 0, footer: 0, bands: [], sheet: null, words: [] };

/** The rooms after the hero, in the order of the page's sections. */
export const ROOM_IDS = ["about", "work", "expertise", "systems", "record", "playground", "contact"] as const;

interface Room {
  /** Camera and target, with z measured from the room's own depth. */
  position: Vec3;
  target: Vec3;
  /** Vertical distance between the five planes. */
  spread: number;
  /** 1 lays the planes side by side, as routes seen from above. */
  lay: number;
  /** 1 loosens the planes back into tangled streams. */
  loose: number;
  /** Width of each plane. */
  width: number;
  /** How strongly the space shows behind the room's content. */
  presence: number;
}

const ROOMS: readonly Room[] = [
  // About: past the last layer, the planes lie level and calm.
  { position: [3.5, 1.7, 0.8], target: [-0.7, -0.5, -7], spread: 0.62, lay: 0, loose: 0, width: 1, presence: 0.7 },
  // Work: the planes open into a wider hall.
  { position: [0, 2.1, 0.8], target: [0, -0.2, -8], spread: 1.15, lay: 0, loose: 0, width: 1.65, presence: 0.62 },
  // Expertise: five separate levels, seen as a cross-section.
  { position: [6.4, 2.7, -0.6], target: [-0.4, 0.1, -6], spread: 1.85, lay: 0, loose: 0, width: 0.85, presence: 0.64 },
  // Systems: from above, the planes are routes.
  { position: [0.02, 7.6, 1.4], target: [0, -0.9, -4], spread: 1, lay: 1, loose: 0, width: 1, presence: 0.55 },
  // Record: side on, tracking along the length.
  { position: [7.8, 2, -2.6], target: [0, -0.1, -3.4], spread: 0.95, lay: 0, loose: 0, width: 0.7, presence: 0.55 },
  // Playground: the streams come loose again.
  { position: [-2.7, -1.35, 0.6], target: [0.3, 0.2, -8], spread: 1.1, lay: 0, loose: 0.62, width: 1.15, presence: 0.62 },
  // Contact: through one last doorway, seen a little from the side so it has depth.
  { position: [2.4, 1.1, 0.8], target: [-0.4, 0, -10], spread: 0.2, lay: 0, loose: 0, width: 1.3, presence: 0.7 },
];

export interface Camera {
  position: Vec3;
  target: Vec3;
  /** Focal length in CSS pixels. */
  focal: number;
  /** Where the middle of the view sits on the canvas, from its centre. */
  offsetX: number;
  offsetY: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const blend = (a: Camera, b: Camera, t: number): Camera =>
  t <= 0
    ? a
    : t >= 1
      ? b
      : {
          position: mix3(a.position, b.position, t),
          target: mix3(a.target, b.target, t),
          focal: Math.exp(mix(Math.log(a.focal), Math.log(b.focal), t)),
          offsetX: mix(a.offsetX, b.offsetX, t),
          offsetY: mix(a.offsetY, b.offsetY, t),
        };

/** Frames a view so that `points` sit inside `box`: the rule the drawings use. */
function fitted(view: View, points: readonly Vec3[], box: Box, layout: WorldLayout): Camera {
  const project = projector(view);
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const point of points) {
    const { u, v } = project(point);
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  const focal = Math.min(box.w / (maxU - minU), box.h / (maxV - minV));
  return {
    ...view,
    focal,
    offsetX: box.x + box.w / 2 - (layout.width / 2 + ((minU + maxU) / 2) * focal),
    offsetY: box.y + box.h / 2 - (layout.height / 2 - ((minV + maxV) / 2) * focal),
  };
}

const isUpright = ({ width, height }: WorldLayout) => width / height < 0.9;

/** The focal length of the rooms: wider on narrow screens, so the space still fits. */
const roomFocal = ({ width, height }: WorldLayout) =>
  (height / 2 / Math.tan((21 * Math.PI) / 180)) * Math.min(1, Math.max(0.6, width / height / 1.25));

/** The hero: at rest, turn onto the axis, walk, pull out, then on past the last frame. */
function heroCamera(progress: number, layout: WorldLayout): Camera {
  const { width, height } = layout;
  const upright = isUpright(layout);
  const rest = fitted(REST_VIEW, FRAME_CORNERS, layout.rest, layout);
  const reading = fitted(
    FRONT_VIEW,
    cornersAt(0),
    { x: width * (upright ? 0.03 : 0.12), y: height * 0.13, w: width * (upright ? 0.94 : 0.76), h: height * 0.62 },
    layout,
  );
  const walked = walkAt(progress) * 3.6;
  const walking: Camera = {
    ...reading,
    position: [0, 0, FRONT_VIEW.position[2] - walked],
    target: [0, 0, FRONT_VIEW.target[2] - walked],
  };
  if (progress < 0.2) return blend(rest, walking, smooth(0.01, 0.2, progress));
  if (progress < 0.68) return walking;

  const whole = fitted(
    upright ? TOP_VIEW : SIDE_VIEW,
    FRAME_CORNERS,
    // On upright screens the layer list takes the foot of the screen.
    { x: width * 0.05, y: height * (upright ? 0.12 : 0.14), w: width * 0.9, h: height * (upright ? 0.56 : 0.62) },
    layout,
  );
  if (progress < 0.84) return blend(walking, whole, smooth(0.68, 0.8, progress));

  const past: Camera = {
    position: [1.4, 0.3, -12],
    target: [0, -0.35, -22],
    focal: roomFocal(layout),
    offsetX: 0,
    offsetY: 0,
  };
  return blend(whole, past, smooth(0.84, 1, progress));
}

/** Depth of the room the camera is in. */
const roomDepth = ({ room, drift }: WorldPose) => -15.8 - 4 * Math.max(0, room - 1) - 2 * drift;

function roomCamera(index: number, depth: number, layout: WorldLayout): Camera {
  const { position, target } = ROOMS[index];
  // Narrow screens stay nearer the axis, where the doorway is.
  const side = isUpright(layout) ? 0.55 : 1;
  return {
    position: [position[0] * side, position[1], depth + position[2]],
    target: [target[0] * side, target[1], depth + target[2]],
    focal: roomFocal(layout),
    offsetX: 0,
    offsetY: 0,
  };
}

export function cameraFor(pose: WorldPose, layout: WorldLayout): Camera {
  const depth = roomDepth(pose);
  if (pose.room < 1) {
    const hero = heroCamera(pose.hero, layout);
    return pose.room <= 0 ? hero : blend(hero, roomCamera(0, depth, layout), pose.room);
  }
  const from = Math.min(ROOMS.length - 1, Math.floor(pose.room) - 1);
  const to = Math.min(ROOMS.length - 1, from + 1);
  return blend(roomCamera(from, depth, layout), roomCamera(to, depth, layout), pose.room - 1 - from);
}

export interface Arrangement {
  spread: number;
  lay: number;
  loose: number;
  width: number;
  presence: number;
}

export function arrangementFor({ hero, room, footer }: WorldPose): Arrangement {
  // In the hero the space is the subject; as the sheet rises it steps back.
  const heroState: Arrangement = { spread: 1, lay: 0, loose: 0, width: 1, presence: mix(1, 0.6, smooth(0.82, 1, hero)) };
  const position = Math.min(ROOMS.length, Math.max(0, room));
  const from = Math.floor(position);
  const t = position - from;
  const a = from === 0 ? heroState : ROOMS[from - 1];
  const b = ROOMS[Math.min(ROOMS.length - 1, from)];
  return {
    spread: mix(a.spread, b.spread, t),
    lay: mix(a.lay, b.lay, t),
    loose: mix(a.loose, b.loose, t),
    width: mix(a.width, b.width, t),
    // Passing a doorway there is no text in the way, so the space comes forward.
    presence: Math.min(1, mix(a.presence, b.presence, t) + (from ? 0.14 * Math.sin(Math.PI * t) : 0)) * (1 - footer),
  };
}
