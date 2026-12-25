/*
 * The space's materials. There are no lights, textures or shadow maps: each
 * surface works out its own shading, which keeps start-up and frames cheap.
 *
 * The canvas is transparent and lies over the page's section backgrounds, so
 * every material asks which surface is behind the pixel it is drawing and takes
 * its colours from that: lit on graphite, ink on paper, white on blue. Colours
 * are written as they appear on screen.
 */
import { FLOOR_Y, FRAME_Z, LANE_HALF_W, LANE_Y, PHASES, REQUEST_X } from "./geometry";

/** How many frames there are to light the floor: five layers and seven doorways. */
export const FRAME_COUNT = 12;

const float = (value: number) => (Number.isInteger(value) ? `${value}.0` : String(value));
const floats = (values: readonly number[]) => `float[${values.length}](${values.map(float).join(", ")})`;

const SURFACE = /* glsl */ `
uniform vec3 uBands[4];
uniform vec4 uSheet;
uniform float uPresence;
/* Brightness of the lamps: full in the hero, low where there is text to read. */
uniform float uGlow;
/* Where the words are (mask.ts), and the canvas's size in its own pixels. */
uniform sampler2D uQuiet;
uniform vec2 uResolution;

/* How much of a surface survives here: all of it in the open, 'keep' behind words. */
float clear(float keep) {
  return mix(1.0, keep, texture2D(uQuiet, gl_FragCoord.xy / uResolution).r);
}

/* 0 graphite, 1 paper, 2 blue. */
float ground() {
  vec2 p = gl_FragCoord.xy;
  if (p.x >= uSheet.x && p.x < uSheet.z && p.y >= uSheet.y && p.y < uSheet.w) return 1.0;
  for (int i = 0; i < 4; i++) {
    if (p.y >= uBands[i].x && p.y < uBands[i].y) return uBands[i].z;
  }
  return 0.0;
}

/* Soft fall-off into depth, and no wall of colour right at the lens. */
float fade(float depth) {
  return smoothstep(0.35, 2.6, depth) * exp(-max(depth - 9.0, 0.0) * 0.055);
}

/* A frame dissolves as the camera passes through it, rather than leaving one
   beam of itself lying across the screen. */
float passing(float depth) {
  return smoothstep(4.0, 5.8, depth);
}

/* The streams stay further from the lens, where they would be broad smears. */
float streamFade(float depth) {
  return smoothstep(1.2, 6.2, depth) * exp(-max(depth - 9.0, 0.0) * 0.055);
}
`;

/* The same arithmetic as flow() in geometry.ts, plus each room's arrangement. */
const FLOW = /* glsl */ `
uniform float uTime;
uniform float uSpread;
uniform float uLay;
uniform float uLoose;
uniform float uWidth;

const float LANE_Y[5] = ${floats(LANE_Y)};
const float FRAME_Z[5] = ${floats(FRAME_Z)};
const vec4 PHASES[5] = vec4[5](${PHASES.map((p) => `vec4(${p.map(float).join(", ")})`).join(", ")});

vec3 flow(int lane, float across, float z) {
  vec4 p = PHASES[lane];
  float x = across * ${float(LANE_HALF_W)};
  float t = uTime;
  float front = smoothstep(0.4, 4.0, z);
  float loose = max(smoothstep(FRAME_Z[lane] - 1.4, FRAME_Z[lane] + 1.2, z), uLoose);
  float dx = (0.42 + 1.1 * front) *
    (0.62 * sin(z * 0.9 + p.x + x * 0.9 + t * 0.35) + 0.38 * sin(z * 2.1 + p.y - x * 0.7 - t * 0.5));
  float dy = (0.36 + 0.7 * front) *
    (0.62 * sin(z * 1.15 + p.z + x * 1.1 - t * 0.4) + 0.38 * sin(z * 2.45 + p.w - x * 0.5 + t * 0.3));
  float sweep = -2.6 * smoothstep(0.5, 6.5, z);
  vec2 level = vec2(x * uWidth, LANE_Y[lane] * uSpread);
  vec2 route = vec2((float(lane) - 2.0) * 1.15 + x * 0.2, -1.05);
  return vec3(mix(level, route, uLay) + loose * vec2(dx + sweep, dy), z);
}
`;

/* ------------------------------------------------------------------ streams */

/* A lane seen edge-on would stack all its lines into one hard stroke. */
const FACING = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;

float facing() {
  float towards = abs(dot(normalize(vNormal), normalize(cameraPosition - vWorld)));
  return smoothstep(0.012, 0.13, towards);
}
`;

/** For ribbons and their lines. position = (across, lane, depth). */
export const STREAM_VERTEX = /* glsl */ `
${FLOW}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vAcross;
varying float vLane;
varying float vDepth;

void main() {
  int lane = int(position.y + 0.5);
  vec3 p = flow(lane, position.x, position.z);
  vec3 across = flow(lane, position.x + 0.03, position.z) - p;
  vec3 along = flow(lane, position.x, position.z - 0.04) - p;
  vNormal = cross(across, along);
  vWorld = p;
  vAcross = position.x;
  vLane = position.y;
  vec4 view = viewMatrix * vec4(p, 1.0);
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}
`;

/** A translucent ribbon: faint body, bright where it turns away, long highlights. */
export const RIBBON_FRAGMENT = /* glsl */ `
${SURFACE}
${FACING}
uniform float uOn[5];
varying float vAcross;
varying float vLane;
varying float vDepth;

void main() {
  float kind = ground();
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
  float sheen = pow(max(dot(reflect(-normalize(vec3(-0.35, 0.85, 0.35)), n), v), 0.0), 22.0)
    + 0.6 * pow(max(dot(reflect(-normalize(vec3(0.8, 0.35, -0.35)), n), v), 0.0), 40.0);
  float edge = smoothstep(1.0 - 1.6 * fwidth(vAcross), 1.0, abs(vAcross));
  float on = uOn[int(vLane + 0.5)];

  vec3 body = mix(vec3(0.33, 0.39, 0.58), vec3(0.32, 0.4, 0.98), on);
  vec3 shine = vec3(0.86, 0.89, 1.0);
  float base = 0.085;
  float weight = 1.0;
  if (kind > 1.5) {
    body = mix(vec3(0.68, 0.74, 0.98), vec3(1.0), on);
    shine = vec3(1.0);
    base = 0.06;
    weight = 0.55;
  } else if (kind > 0.5) {
    body = mix(vec3(0.42, 0.48, 0.7), vec3(0.14, 0.21, 0.78), on);
    shine = vec3(1.0);
    base = 0.14;
    weight = 0.75;
  }
  vec3 colour = mix(body, shine, clamp((sheen + rim * 0.45) * uGlow, 0.0, 1.0));
  float alpha = base + on * 0.13 + rim * 0.14 * uGlow + sheen * 0.28 * uGlow + edge * (0.22 + on * 0.14);
  gl_FragColor = vec4(colour, alpha * weight * uPresence * streamFade(vDepth) * facing() * clear(0.25));
}
`;

/** The fine lines that run along each ribbon. */
export const LINE_FRAGMENT = /* glsl */ `
${SURFACE}
${FACING}
uniform float uOn[5];
varying float vLane;
varying float vDepth;

void main() {
  float kind = ground();
  float on = uOn[int(vLane + 0.5)];
  vec3 colour = mix(vec3(0.76, 0.8, 0.92), vec3(0.6, 0.66, 1.0), on);
  float alpha = 0.17 + on * 0.55;
  if (kind > 1.5) {
    colour = vec3(0.93, 0.94, 1.0);
    alpha = 0.16 + on * 0.4;
  } else if (kind > 0.5) {
    colour = mix(vec3(0.2, 0.25, 0.45), vec3(0.14, 0.21, 0.78), on);
    alpha = 0.22 + on * 0.55;
  }
  // Far off, the lanes would close into a burst of bright lines.
  float far = exp(-max(vDepth - 10.0, 0.0) * 0.08);
  gl_FragColor = vec4(colour, alpha * uPresence * streamFade(vDepth) * far * facing() * clear(0.2));
}
`;

/** The streams laid flat on the floor, as the shadow they cast. */
export const SHADOW_VERTEX = /* glsl */ `
${FLOW}
varying float vAcross;
varying float vHeight;
varying float vDepth;

void main() {
  int lane = int(position.y + 0.5);
  vec3 p = flow(lane, position.x, position.z);
  vHeight = p.y - ${float(FLOOR_Y)};
  vec3 dropped = vec3(p.x + vHeight * 0.3, ${float(FLOOR_Y)} + 0.004, p.z - vHeight * 0.12);
  vAcross = position.x;
  vec4 view = viewMatrix * vec4(dropped, 1.0);
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}
`;

export const SHADOW_FRAGMENT = /* glsl */ `
${SURFACE}
varying float vAcross;
varying float vHeight;
varying float vDepth;

void main() {
  float soft = 1.0 - smoothstep(0.4, 1.0, abs(vAcross));
  float strength = max(0.14 - vHeight * 0.03, 0.0) * (ground() > 0.5 ? 0.75 : 1.0);
  gl_FragColor = vec4(0.02, 0.03, 0.09, soft * strength * uPresence * streamFade(vDepth) * clear(0.4));
}
`;

/* ------------------------------------------------------------------- frames */

export const SOLID_VERTEX = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDepth;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 view = viewMatrix * world;
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}
`;

/** Matte grey, lit by a key light and by the slot of light under its own head. */
export const FRAME_FRAGMENT = /* glsl */ `
${SURFACE}
uniform float uOn;
uniform float uShown;
/* The slot: its height, depth and half width. */
uniform vec3 uSlot;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDepth;

void main() {
  float kind = ground();
  vec3 n = normalize(vNormal);
  float key = max(dot(n, normalize(vec3(-0.5, 0.65, 0.57))), 0.0);
  float fill = max(dot(n, normalize(vec3(0.8, 0.2, 0.55))), 0.0);
  vec3 to = vec3(clamp(vWorld.x, -uSlot.z, uSlot.z), uSlot.x, uSlot.y) - vWorld;
  float d2 = dot(to, to);
  float lamp = max(dot(n, to * inversesqrt(d2 + 0.0001)) * 0.7 + 0.3, 0.0) / (1.0 + d2 * 1.4);

  vec3 colour;
  vec3 air;
  float weight = 1.0;
  if (kind > 1.5) {
    colour = mix(vec3(0.2, 0.27, 0.68), vec3(0.72, 0.77, 0.96), clamp(key * 0.8 + fill * 0.3, 0.0, 1.0));
    colour = mix(colour, vec3(1.0), uOn * lamp);
    air = vec3(0.141, 0.212, 0.78);
    weight = 0.6;
  } else if (kind > 0.5) {
    colour = mix(vec3(0.68, 0.7, 0.73), vec3(0.985, 0.99, 0.985), clamp(key * 0.9 + fill * 0.35 + 0.08, 0.0, 1.0));
    colour = mix(colour, vec3(0.14, 0.21, 0.78), uOn * (0.2 + lamp * 0.6));
    air = vec3(0.835, 0.847, 0.839);
    weight = 0.85;
  } else {
    colour = vec3(0.135, 0.15, 0.172) + key * vec3(0.27, 0.28, 0.3) + fill * vec3(0.07, 0.08, 0.11);
    colour += lamp * uGlow * mix(vec3(0.66, 0.7, 0.77), vec3(0.36, 0.44, 1.0), uOn) * (0.8 + 0.5 * uOn);
    air = vec3(0.075, 0.078, 0.086);
  }
  // Distance turns a frame into the surface behind it, not into glass.
  colour = mix(air, colour, exp(-max(vDepth - 9.0, 0.0) * 0.042));
  float alpha = weight * uShown * uPresence * passing(vDepth) * clear(0.12);
  // A solid frame writes depth: what has faded away must not go on hiding.
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(colour, alpha);
}
`;

/** The crisp arrises of a frame. */
export const EDGE_FRAGMENT = /* glsl */ `
${SURFACE}
uniform float uOn;
uniform float uShown;
varying float vDepth;

void main() {
  float kind = ground();
  vec3 colour = mix(vec3(0.6, 0.64, 0.73), vec3(0.6, 0.66, 1.0), uOn);
  float alpha = 0.2 + uOn * 0.4;
  if (kind > 1.5) {
    colour = vec3(0.9, 0.92, 1.0);
    alpha = 0.2 + uOn * 0.3;
  } else if (kind > 0.5) {
    colour = mix(vec3(0.34, 0.37, 0.45), vec3(0.14, 0.21, 0.78), uOn);
    alpha = 0.26 + uOn * 0.4;
  }
  gl_FragColor = vec4(colour, alpha * uShown * uPresence * fade(vDepth) * passing(vDepth) * clear(0.12));
}
`;

/** The slot of light under the head of a frame. */
export const SLOT_FRAGMENT = /* glsl */ `
${SURFACE}
uniform float uOn;
uniform float uShown;
varying float vDepth;

void main() {
  float kind = ground();
  vec3 colour = mix(vec3(0.93, 0.95, 1.0), vec3(0.56, 0.62, 1.0), uOn);
  if (kind > 0.5 && kind < 1.5) colour = mix(vec3(0.3, 0.34, 0.5), vec3(0.14, 0.21, 0.78), uOn);
  float alpha = (0.72 + 0.28 * uOn) * mix(0.35, 1.0, uGlow);
  gl_FragColor = vec4(colour, alpha * uShown * uPresence * fade(vDepth) * passing(vDepth) * clear(0.1));
}
`;

/* -------------------------------------------------------------------- floor */

/** Contact shadows under each frame, the light its slot throws, and the request's line. */
export const FLOOR_FRAGMENT = /* glsl */ `
${SURFACE}
uniform float uFrameZ[${FRAME_COUNT}];
uniform float uFrameW[${FRAME_COUNT}];
uniform float uFrameOn[${FRAME_COUNT}];
uniform float uFrameShown[${FRAME_COUNT}];
/* Depth the request has reached. */
uniform float uHead;
varying vec3 vWorld;
varying float vDepth;

void main() {
  float kind = ground();
  float shade = 0.0;
  float lit = 0.0;
  vec3 light = vec3(0.0);
  for (int i = 0; i < ${FRAME_COUNT}; i++) {
    float dz = vWorld.z - uFrameZ[i];
    float beyond = max(abs(vWorld.x) - uFrameW[i], 0.0);
    shade += uFrameShown[i] * exp(-dz * dz * 12.0 - beyond * beyond * 6.0);
    float pool = 1.0 / (1.0 + dz * dz * 1.5 + beyond * beyond * 1.6);
    pool *= pool * uFrameShown[i] * (0.6 + uFrameOn[i] * 0.9);
    lit += pool;
    light += pool * mix(vec3(0.56, 0.62, 0.74), vec3(0.36, 0.44, 1.0), uFrameOn[i]);
  }
  shade = clamp(shade, 0.0, 1.0);

  float line = 1.0 - smoothstep(0.4, 1.4, abs(vWorld.x - (${float(REQUEST_X)})) / max(fwidth(vWorld.x), 0.0001));
  float passed = smoothstep(-0.25, 0.25, vWorld.z - uHead);
  float reach = 1.0 - smoothstep(2.8, 6.5, abs(vWorld.x));

  vec3 colour = light / max(lit, 0.001);
  float alpha = (0.022 + lit * 0.14 * uGlow) * (1.0 - shade * 0.75) * reach;
  vec3 ink = mix(vec3(0.52, 0.55, 0.66), vec3(0.6, 0.66, 1.0), passed);
  float strength = 0.24 + passed * 0.55 * uGlow;
  if (kind > 1.5) {
    colour = vec3(0.04, 0.07, 0.36);
    alpha = shade * 0.22 * reach;
    ink = vec3(1.0);
    strength = 0.18 + passed * 0.22;
  } else if (kind > 0.5) {
    colour = vec3(0.1, 0.13, 0.22);
    alpha = shade * 0.17 * reach;
    ink = mix(vec3(0.36, 0.4, 0.5), vec3(0.14, 0.21, 0.78), passed);
    strength = 0.2 + passed * 0.3;
  }
  colour = mix(colour, ink, line);
  alpha = mix(alpha, strength, line);
  gl_FragColor = vec4(colour, alpha * uPresence * fade(vDepth) * clear(0.65));
}
`;
