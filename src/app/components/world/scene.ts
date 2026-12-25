/*
 * The space in three.js. Everything is a pure function of where the page is, the
 * pointer and a short drift of the streams; frames are drawn only while one of
 * those is changing, and everything created here is disposed. It touches no DOM,
 * so it can run in a worker (scene.worker.ts) or on the main thread.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  EdgesGeometry,
  LineSegments,
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DOORS, FLOOR_Y, FLOW_Z, FRAME, FRAME_Z, LANE_HALF_W, laneLines, smooth, walkAt } from "./geometry";
import { START, arrangementFor, cameraFor, type WorldLayout, type WorldPose } from "./journey";
import { createQuietMask, MASK_SIZE } from "./mask";
import {
  EDGE_FRAGMENT,
  FLOOR_FRAGMENT,
  FRAME_COUNT,
  FRAME_FRAGMENT,
  LINE_FRAGMENT,
  RIBBON_FRAGMENT,
  SHADOW_FRAGMENT,
  SHADOW_VERTEX,
  SLOT_FRAGMENT,
  SOLID_VERTEX,
  STREAM_VERTEX,
} from "./shaders";

/** Layers a section wants lit, as bits: interface is 1, intelligence 16. */
export interface LitLayers {
  work: number;
  expertise: number;
}

export interface WorldScene {
  ready: Promise<void>;
  setLayout(layout: WorldLayout): void;
  setPose(pose: WorldPose, immediate?: boolean): void;
  setPointer(x: number, y: number): void;
  setLayers(lit: LitLayers): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

export interface SceneOptions {
  /** Phones and small screens: fewer lines, coarser ribbons, no cast shadows. */
  compact: boolean;
  onContext(lost: boolean): void;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
/** How long the streams keep moving after the last input, then ease to rest (ms). */
const AWAKE = 2600;
const SETTLE = 1900;

export function createWorldScene(canvas: HTMLCanvasElement | OffscreenCanvas, options: SceneOptions): WorldScene {
  const { compact } = options;
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(resource: T) => {
    owned.push(resource);
    return resource;
  };

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  scene.matrixWorldAutoUpdate = true;
  const camera = new PerspectiveCamera(40, 1, 0.1, 140);

  /* ------------------------------------------------------------- uniforms */
  const quiet = createQuietMask();
  const quietTexture = own(new DataTexture(quiet.data, MASK_SIZE, MASK_SIZE, RedFormat));
  quietTexture.magFilter = quietTexture.minFilter = LinearFilter;
  quietTexture.needsUpdate = true;
  /** The boxes the mask was last drawn from. */
  let drawn: number[] | null = null;

  const shared = {
    uQuiet: { value: quietTexture },
    uResolution: { value: new Vector2(1, 1) },
    uBands: { value: [new Vector3(), new Vector3(), new Vector3(), new Vector3()] },
    uSheet: { value: new Vector4() },
    uPresence: { value: 1 },
    uGlow: { value: 1 },
    uTime: { value: 0 },
    uSpread: { value: 1 },
    uLay: { value: 0 },
    uLoose: { value: 0 },
    uWidth: { value: 1 },
    uOn: { value: [0, 0, 0, 0, 0] },
  };

  const material = (
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, { value: unknown }> = {},
  ) =>
    own(
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { ...shared, ...uniforms },
        transparent: true,
        depthWrite: false,
      }),
    );

  /* -------------------------------------------------------------- streams */
  const span = (from: number, to: number, count: number) =>
    Array.from({ length: count }, (_, i) => from + ((to - from) * i) / count);
  // Finer where the streams are tangled, coarser where they have settled.
  const depths = [
    ...span(FLOW_Z.near, -16, compact ? 130 : 230),
    ...span(-16, FLOW_Z.far, compact ? 80 : 140),
    FLOW_Z.far,
  ];

  /** Strips along the depth at each of `across`, joined side to side or not. */
  const streams = (across: (lane: number) => number[], join: "surface" | "lines") => {
    const positions: number[] = [];
    const index: number[] = [];
    // Bottom lane first: seen from above, that is the far one.
    for (let lane = 4; lane >= 0; lane--) {
      const columns = across(lane);
      const first = positions.length / 3;
      const rows = depths.length;
      for (const x of columns) for (const z of depths) positions.push(x, lane, z);
      for (let column = 0; column < columns.length; column++) {
        for (let row = 0; row < rows - 1; row++) {
          const a = first + column * rows + row;
          if (join === "lines") index.push(a, a + 1);
          else if (column < columns.length - 1) index.push(a, a + rows, a + 1, a + 1, a + rows, a + rows + 1);
        }
      }
    }
    const geometry = own(new BufferGeometry());
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    geometry.setIndex(index);
    return geometry;
  };

  const strips = compact ? 5 : 8;
  const ribbonGeometry = streams(() => span(-1, 1, strips).concat(1), "surface");
  const lineCount = compact ? 6 : 11;
  const lineGeometry = streams(() => laneLines(lineCount).map((x) => x / LANE_HALF_W), "lines");

  const ribbonMaterial = material(STREAM_VERTEX, RIBBON_FRAGMENT);
  ribbonMaterial.side = DoubleSide;
  ribbonMaterial.forceSinglePass = true;
  const ribbons = new Mesh(ribbonGeometry, ribbonMaterial);
  const lines = new LineSegments(lineGeometry, material(STREAM_VERTEX, LINE_FRAGMENT));
  ribbons.renderOrder = 4;
  lines.renderOrder = 5;
  ribbons.frustumCulled = lines.frustumCulled = false;
  scene.add(ribbons, lines);

  if (!compact) {
    const shadowMaterial = material(SHADOW_VERTEX, SHADOW_FRAGMENT);
    shadowMaterial.side = DoubleSide;
    shadowMaterial.forceSinglePass = true;
    const shadows = new Mesh(ribbonGeometry, shadowMaterial);
    shadows.renderOrder = 1;
    shadows.frustumCulled = false;
    scene.add(shadows);
  }

  /* --------------------------------------------------------------- frames */
  const merge = (parts: BufferGeometry[]) => {
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!merged) throw new Error("Geometry parts could not be merged");
    return own(merged);
  };

  const specs = [
    ...FRAME_Z.map((z) => ({ z, halfW: FRAME.halfW as number, halfH: FRAME.halfH as number, door: false })),
    ...DOORS.map((door) => ({ ...door, door: true })),
  ];

  const frames = specs.map(({ z, halfW, halfH, door }) => {
    const { beam } = FRAME;
    const depth = door ? FRAME.depth * 0.75 : FRAME.depth;
    const body = merge([
      new BoxGeometry(2 * (halfW + beam), beam, depth).translate(0, halfH + beam / 2, 0),
      new BoxGeometry(2 * (halfW + beam), beam, depth).translate(0, -halfH - beam / 2, 0),
      new BoxGeometry(beam, 2 * halfH, depth).translate(-halfW - beam / 2, 0, 0),
      new BoxGeometry(beam, 2 * halfH, depth).translate(halfW + beam / 2, 0, 0),
    ]);
    // Every frame stands on the same floor, however tall it is.
    const y = halfH - FRAME.halfH;
    const uniforms = {
      uOn: { value: 0 },
      uShown: { value: door ? 0 : 1 } as { value: number },
      uSlot: { value: new Vector3(y + halfH - 0.03, z, halfW * 0.72) },
    };
    const face = material(SOLID_VERTEX, FRAME_FRAGMENT, uniforms);
    const mesh = new Mesh(body, face);
    const edges = new LineSegments(own(new EdgesGeometry(body)), material(SOLID_VERTEX, EDGE_FRAGMENT, uniforms));
    const slot = new Mesh(
      own(new BoxGeometry(halfW * 1.44, 0.034, 0.04).translate(0, halfH - 0.022, depth / 2 - 0.05)),
      material(SOLID_VERTEX, SLOT_FRAGMENT, uniforms),
    );
    mesh.renderOrder = 2;
    edges.renderOrder = 3;
    slot.renderOrder = 3;
    for (const part of [mesh, edges, slot]) {
      part.position.set(0, y, z);
      scene.add(part);
    }
    return { z, halfW, door, uniforms, face, parts: [mesh, edges, slot] };
  });

  /* ---------------------------------------------------------------- floor */
  const floorUniforms = {
    uFrameZ: { value: specs.map((spec) => spec.z) },
    uFrameW: { value: specs.map((spec) => spec.halfW + FRAME.beam) },
    uFrameOn: { value: new Array<number>(FRAME_COUNT).fill(0) },
    uFrameShown: { value: specs.map((spec): number => (spec.door ? 0 : 1)) },
    uHead: { value: 6.5 },
  };
  const floor = new Mesh(
    own(new PlaneGeometry(14, 80).rotateX(-Math.PI / 2).translate(0, FLOOR_Y, -30)),
    material(SOLID_VERTEX, FLOOR_FRAGMENT, floorUniforms),
  );
  floor.renderOrder = 0;
  floor.frustumCulled = false;
  scene.add(floor);

  /* ---------------------------------------------------------------- state */
  let layout: WorldLayout | null = null;
  let target: WorldPose = START;
  const current = { hero: 0, room: 0, drift: 0, footer: 0 };
  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  let lit: LitLayers = { work: 0, expertise: 0 };
  const on = shared.uOn.value;
  let lampsSettled = true;
  let visible = true;
  let disposed = false;
  let lost = false;
  let request = 0;
  let previous = 0;
  let input = 0;

  /** Moves the arrangement, camera and lamps to match the eased page position. */
  const apply = (dt: number) => {
    if (!layout) return;
    const { width, height } = layout;
    const pose: WorldPose = { ...target, ...current };
    const { hero, room } = pose;

    const arrangement = arrangementFor(pose);
    shared.uSpread.value = arrangement.spread;
    shared.uLay.value = arrangement.lay;
    shared.uLoose.value = arrangement.loose;
    shared.uWidth.value = arrangement.width;
    shared.uPresence.value = arrangement.presence;
    shared.uGlow.value = 1 - 0.7 * Math.max(clamp(room), smooth(0.86, 1, hero));

    const view = cameraFor(pose, layout);
    const sway = room < 0.5 ? 1 : 0.6;
    camera.position.set(
      view.position[0] + pointer.x * 0.32 * sway,
      view.position[1] - pointer.y * 0.2 * sway,
      view.position[2],
    );
    camera.lookAt(view.target[0], view.target[1], view.target[2]);
    camera.fov = (2 * Math.atan(height / 2 / view.focal) * 180) / Math.PI;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, -view.offsetX, -view.offsetY, width, height);

    /* Which layers are lit: the one being walked past, or those a section asks for. */
    const walking = smooth(0.15, 0.21, hero) * (1 - smooth(0.7, 0.75, hero)) * (1 - clamp(room));
    const near = (n: number) => clamp(1 - Math.abs(room - n) * 1.6);
    lampsSettled = true;
    for (let lane = 0; lane < 5; lane++) {
      const goal = clamp(
        walking * clamp(1 - Math.abs(walkAt(hero) - lane) * 1.3) +
          ((lit.work >> lane) & 1) * near(2) +
          ((lit.expertise >> lane) & 1) * near(3),
      );
      on[lane] = dt ? damp(on[lane], goal, 9, dt) : goal;
      if (Math.abs(on[lane] - goal) > 0.004) lampsSettled = false;
      else on[lane] = goal;
    }

    const doors = smooth(0.86, 1, hero);
    // Upright screens would cut the sides off the broad doorways, leaving bars.
    const narrow = clamp((width / height) * 1.25, 0.62, 1);
    frames.forEach((frame, i) => {
      let shown = 1;
      let active = i < 5 ? on[i] : 0;
      if (frame.door) {
        shown = doors;
        for (const part of frame.parts) part.scale.x = narrow;
        floorUniforms.uFrameW.value[i] = (frame.halfW + FRAME.beam) * narrow;
        frame.uniforms.uSlot.value.z = frame.halfW * 0.72 * narrow;
        // A doorway lights as it is passed through; the last one, on arrival.
        const j = i - 5;
        const t = room - (j + 1);
        active = j === DOORS.length - 1 ? smooth(6.4, 7, room) : t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0;
      }
      frame.uniforms.uOn.value = active;
      frame.uniforms.uShown.value = shown;
      floorUniforms.uFrameOn.value[i] = active;
      floorUniforms.uFrameShown.value[i] = shown;
      // Solid while they are the subject; see-through once they sit behind text.
      frame.face.depthWrite = arrangement.presence > 0.9;
      for (const part of frame.parts) part.visible = shown > 0.01;
    });

    // The request: waiting ahead, then at the frame being read, then ahead of the camera.
    const walked = hero < 0.2 ? 6.5 * (1 - smooth(0.13, 0.2, hero)) : -3.6 * walkAt(hero);
    const onward = walked + (FRAME_Z[4] - 1 - walked) * smooth(0.7, 0.86, hero);
    floorUniforms.uHead.value = onward + (view.position[2] - 4.5 - onward) * clamp(room);

    /* The page's surfaces, in the canvas's own pixels (origin bottom left). */
    const scale = renderer.getPixelRatio();
    shared.uBands.value.forEach((band, i) => {
      const source = target.bands[i];
      if (source) band.set((height - source[1]) * scale, (height - source[0]) * scale, source[2]);
      else band.set(0, 0, 0);
    });
    const sheet = target.sheet;
    if (sheet) {
      shared.uSheet.value.set(
        sheet[0] * scale,
        (height - sheet[3]) * scale,
        sheet[2] * scale,
        (height - sheet[1]) * scale,
      );
    } else shared.uSheet.value.set(0, 0, 0, 0);

    if (drawn !== target.words) {
      drawn = target.words;
      quiet.draw(drawn, width, height);
      quietTexture.needsUpdate = true;
    }
  };

  const draw = () => {
    if (shared.uPresence.value > 0.002) renderer.render(scene, camera);
    else renderer.clear();
  };

  const frame = (now: number) => {
    request = 0;
    if (disposed || lost || !layout) return;
    const dt = previous ? Math.min((now - previous) / 1000, 1 / 30) : 1 / 60;
    previous = now;

    let settled = true;
    for (const key of ["hero", "room", "drift", "footer"] as const) {
      current[key] = damp(current[key], target[key], 9, dt);
      if (Math.abs(current[key] - target[key]) < 0.0006) current[key] = target[key];
      else settled = false;
    }
    pointer.x = damp(pointer.x, pointerTarget.x, 4, dt);
    pointer.y = damp(pointer.y, pointerTarget.y, 4, dt);
    if (pointer.distanceTo(pointerTarget) < 0.002) pointer.copy(pointerTarget);
    else settled = false;

    // The streams drift for a moment after any input, then come to rest.
    const speed = clamp(1 - (now - input - AWAKE) / SETTLE);
    shared.uTime.value += dt * speed;

    apply(dt);
    draw();
    if (!settled || !lampsSettled || speed > 0) invalidate();
    else previous = 0;
  };

  function invalidate() {
    if (!request && visible && !disposed && !lost) request = requestAnimationFrame(frame);
  }

  const wake = () => {
    input = performance.now();
    invalidate();
  };

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    options.onContext(true);
  };
  const onRestored = () => {
    lost = false;
    previous = 0;
    options.onContext(false);
    wake();
  };
  const events: EventTarget = canvas;
  events.addEventListener("webglcontextlost", onLost);
  events.addEventListener("webglcontextrestored", onRestored);

  let resolveReady = () => {};
  let rejectReady: (reason: unknown) => void = () => {};
  const ready = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  let compiling = false;

  return {
    ready,

    setLayout(next) {
      layout = next;
      const limit = compact ? 1.25 : 1.6;
      const budget = Math.sqrt((compact ? 1.4e6 : 3.2e6) / Math.max(1, next.width * next.height));
      renderer.setPixelRatio(Math.min(next.dpr, limit, Math.max(1, budget)));
      renderer.setSize(next.width, next.height, false);
      renderer.getDrawingBufferSize(shared.uResolution.value);
      drawn = null;
      if (!compiling) {
        // Compile shaders off the main path, then draw the first frame.
        compiling = true;
        Object.assign(current, { hero: target.hero, room: target.room, drift: target.drift, footer: target.footer });
        apply(0);
        renderer.compileAsync(scene, camera).then(() => {
          if (disposed) return;
          input = performance.now();
          frame(input);
          resolveReady();
        }, rejectReady);
        return;
      }
      // Resizing clears the canvas: draw again at once, not on the next frame.
      apply(0);
      draw();
      wake();
    },

    setPose(next, immediate) {
      const moved =
        next.hero !== target.hero ||
        next.room !== target.room ||
        next.drift !== target.drift ||
        next.footer !== target.footer;
      target = next;
      if (immediate) {
        Object.assign(current, { hero: next.hero, room: next.room, drift: next.drift, footer: next.footer });
      }
      if (moved) wake();
      else invalidate();
    },

    setPointer(x, y) {
      pointerTarget.set(x, y);
      wake();
    },

    setLayers(next) {
      lit = next;
      wake();
    },

    setVisible(value) {
      visible = value;
      if (visible) {
        previous = 0;
        invalidate();
      } else if (request) {
        cancelAnimationFrame(request);
        request = 0;
      }
    },

    dispose() {
      disposed = true;
      cancelAnimationFrame(request);
      events.removeEventListener("webglcontextlost", onLost);
      events.removeEventListener("webglcontextrestored", onRestored);
      owned.forEach((resource) => resource.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
