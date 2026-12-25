/*
 * The hero assembly in three.js. Everything that moves is a pure function of the
 * scroll progress and the pointer, frames are drawn only when one of those
 * changes, and everything created here is disposed. It touches no DOM, so it can
 * run in a worker (scene.worker.ts) or on the main thread.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  Path,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { blastedTexture, brushedTexture, createStudioEnvironment, makeCanvas, random } from "@/lib/three/studio";
import {
  CAMERA_DISTANCE as D,
  CHANNELS,
  CONDUIT,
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
} from "./spec";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Stage size and the two places the assembly is framed, in CSS pixels. */
export interface Frames {
  width: number;
  height: number;
  /** Device pixel ratio of the screen. */
  dpr: number;
  rest: Box;
  exploded: Box;
}

export interface Anchor {
  x: number;
  y: number;
  /** Distance from the label band to the plate it names. */
  lead: number;
}

export interface HeroScene {
  ready: Promise<void>;
  setFrames(frames: Frames): void;
  setProgress(progress: number, immediate?: boolean): void;
  setPointer(x: number, y: number): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

export interface SceneOptions {
  compact: boolean;
  finePointer: boolean;
  /** Where each plate's label belongs on screen, after every frame. */
  onFrame(anchors: Anchor[], progress: number): void;
  onContext(lost: boolean): void;
}

const PI = Math.PI;
const rad = (degrees: number) => (degrees * PI) / 180;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Eased progress of p through the window [a, b]. */
const win = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a));
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};
const damp = (from: number, to: number, rate: number, dt: number) =>
  lerp(from, to, 1 - Math.exp(-rate * dt));

/** When the request reaches each plate, in scroll progress. */
const ARRIVAL = [0.56, 0.615, 0.67, 0.725, 0.78];

export function createHeroScene(canvas: HTMLCanvasElement | OffscreenCanvas, options: SceneOptions): HeroScene {
  const curveSegments = options.compact ? 6 : 10;
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(resource: T) => {
    owned.push(resource);
    return resource;
  };

  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(20, 1, D - 8, D + 10);
  let environment = createStudioEnvironment(renderer);
  scene.environment = environment.texture;

  /* ------------------------------------------------------------ materials */
  const textureSize = options.compact ? 512 : 1024;
  const brush = own(brushedTexture(textureSize));
  brush.repeat.set(0.42, 0.42);
  const blast = own(blastedTexture(256));
  blast.repeat.set(3, 3);

  const standard = (parameters: ConstructorParameters<typeof MeshStandardMaterial>[0]) =>
    own(new MeshStandardMaterial(parameters));

  const brushed = own(
    new MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 1,
      roughness: 0.44,
      roughnessMap: brush,
      anisotropy: 0.55,
      anisotropyRotation: PI / 2,
    }),
  );
  const anodised = standard({ vertexColors: true, metalness: 0.9, roughness: 0.58, roughnessMap: blast });
  const turned = standard({ color: "#c6cacf", metalness: 1, roughness: 0.34, roughnessMap: brush });
  const pinMetal = standard({ color: "#dde1e6", metalness: 0.6, roughness: 0.46 });
  const chrome = standard({ color: "#dfe2e6", metalness: 1, roughness: 0.12 });
  const dark = standard({ color: "#3a4049", metalness: 0.85, roughness: 0.55 });
  const blue = standard({ color: "#2f45e0", metalness: 0.85, roughness: 0.34 });
  const node = standard({ color: "#555d69", metalness: 0.9, roughness: 0.4, emissive: "#8f9dff", emissiveIntensity: 0 });
  const bands = THICKNESS.map(() =>
    standard({ color: "#12141a", metalness: 0.7, roughness: 0.42, emissive: "#8f9dff", emissiveIntensity: 0 }),
  );
  const signal = own(new MeshBasicMaterial({ color: new Color("#8f9dff").multiplyScalar(1.5), toneMapped: false }));
  const wire = own(new MeshBasicMaterial({ color: "#8f9dff", transparent: true, opacity: 0, depthWrite: false }));

  /* ------------------------------------------------------------- geometry */
  const rounded = <P extends Path>(path: P, x: number, y: number, w: number, h: number, r: number): P => {
    const hw = w / 2;
    const hh = h / 2;
    path.moveTo(x + hw, y - (hh - r));
    path.lineTo(x + hw, y + hh - r);
    path.absarc(x + hw - r, y + hh - r, r, 0, PI / 2, false);
    path.lineTo(x - (hw - r), y + hh);
    path.absarc(x - (hw - r), y + hh - r, r, PI / 2, PI, false);
    path.lineTo(x - hw, y - (hh - r));
    path.absarc(x - (hw - r), y - (hh - r), r, PI, PI * 1.5, false);
    path.lineTo(x + hw - r, y - hh);
    path.absarc(x + hw - r, y - (hh - r), r, PI * 1.5, PI * 2, false);
    return path;
  };

  const extrude = (shape: Shape, depth: number, bevel: number, from: number) => {
    const geometry = new ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
      curveSegments,
    });
    geometry.translate(0, 0, from + bevel);
    return geometry;
  };

  const merge = (parts: BufferGeometry[]) => {
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!merged) throw new Error("Geometry parts could not be merged");
    return own(merged);
  };

  const outlineOf = (layer: number, inset: number) => {
    const shape = rounded(new Shape(), 0, 0, (PLATE.halfW - inset) * 2, (PLATE.halfH - inset) * 2, PLATE.radius);
    for (const name of CUTS[layer]) {
      const o = WINDOWS[name];
      shape.holes.push(rounded(new Path(), o.x, o.y, o.w + inset * 2, o.h + inset * 2, o.r));
    }
    if (layer > 0) {
      shape.holes.push(new Path().absarc(CONDUIT.x, CONDUIT.y, CONDUIT.r + inset, 0, PI * 2, true));
    }
    return shape;
  };

  /** Three extrusions: two slabs with a groove between them, chamfers tinted. */
  const plateBody = (layer: number, face: string, edge: string) => {
    const t = THICKNESS[layer];
    const upper = 0.048;
    const neck = 0.022;
    const body = merge([
      extrude(outlineOf(layer, 0), upper, PLATE.chamfer, -upper),
      extrude(outlineOf(layer, 0.035), neck, 0, -upper - neck),
      extrude(outlineOf(layer, 0), t - upper - neck, PLATE.chamfer, -t),
    ]);
    toCreasedNormals(body, PI / 6);
    const normal = body.getAttribute("normal");
    const colours = new Float32Array(normal.count * 3);
    const faceColour = new Color(face);
    const edgeColour = new Color(edge);
    for (let i = 0; i < normal.count; i++) {
      const nz = Math.abs(normal.getZ(i));
      (nz > 0.3 && nz < 0.95 ? edgeColour : faceColour).toArray(colours, i * 3);
    }
    body.setAttribute("color", new BufferAttribute(colours, 3));
    return body;
  };

  const disc = (r: number, height: number, segments = 32) =>
    new CylinderGeometry(r, r, height, segments).rotateX(PI / 2);

  const solid = (geometry: BufferGeometry, material: Material, parent: Object3D) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const instanced = (geometry: BufferGeometry, material: Material, count: number, parent: Object3D) => {
    const mesh = own(new InstancedMesh(geometry, material, count));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };

  const placer = new Object3D();
  const place = (mesh: InstancedMesh, index: number, x: number, y: number, z: number, sz = 1) => {
    placer.position.set(x, y, z);
    placer.scale.set(1, 1, sz);
    placer.updateMatrix();
    mesh.setMatrixAt(index, placer.matrix);
  };

  /* --------------------------------------------------------------- plates */
  const assembly = new Group();
  scene.add(assembly);

  const hex = () => {
    const path = new Path();
    for (let k = 0; k <= 6; k++) {
      const a = (k * PI) / 3 + 0.3;
      path[k ? "lineTo" : "moveTo"](Math.cos(a) * 0.022, Math.sin(a) * 0.022);
    }
    return path;
  };

  const plates = THICKNESS.map((thickness, layer) => {
    const group = new Group();
    assembly.add(group);
    const light = layer % 2 === 0;
    solid(
      plateBody(layer, light ? "#aeb3b9" : "#2b3039", light ? "#f2f4f6" : "#b6bcc4"),
      light ? brushed : anodised,
      group,
    );

    // Socket screws, in the finish that contrasts with the plate.
    solid(
      merge(
        SCREWS.map(([x, y]) => {
          const head = new Shape().absarc(0, 0, 0.05, 0, PI * 2, false);
          head.holes.push(hex());
          return extrude(head, 0.02, 0.004, -0.006).translate(x, y, 0);
        }),
      ),
      light ? dark : turned,
      group,
    );

    // The band in the groove lights as the request passes.
    const ring = rounded(new Shape(), 0, 0, (PLATE.halfW - 0.016) * 2, (PLATE.halfH - 0.016) * 2, PLATE.radius);
    ring.holes.push(rounded(new Path(), 0, 0, (PLATE.halfW - 0.034) * 2, (PLATE.halfH - 0.034) * 2, PLATE.radius));
    solid(own(extrude(ring, 0.012, 0, -0.065)), bands[layer], group).castShadow = false;

    return { group, thickness };
  });

  // Interface: the scribed layout grid and a knurled dial.
  solid(
    merge(
      gridSegments().map(([x1, y1, x2, y2]) =>
        new BoxGeometry(Math.max(Math.abs(x2 - x1), 0.006), Math.max(Math.abs(y2 - y1), 0.006), 0.002).translate(
          (x1 + x2) / 2,
          (y1 + y2) / 2,
          0.0012,
        ),
      ),
    ),
    dark,
    plates[0].group,
  ).castShadow = false;

  const dial = new Group();
  dial.position.set(DIAL.x, DIAL.y, 0);
  plates[0].group.add(dial);
  solid(own(disc(DIAL.r, 0.016, 48).translate(0, 0, 0.008)), dark, dial);
  solid(
    merge([
      disc(DIAL.r * 0.84, 0.072, 48).translate(0, 0, 0.04),
      ...Array.from({ length: 48 }, (_, k) =>
        new BoxGeometry(0.022, 0.011, 0.066).translate(DIAL.r * 0.85, 0, 0.038).rotateZ((k * PI) / 24),
      ),
    ]),
    turned,
    dial,
  );
  solid(own(disc(0.022, 0.008, 20).translate(0, DIAL.r * 0.5, 0.079)), blue, dial);

  // API: sockets on bus bars, with contacts that rise when a request arrives.
  const socket = new LatheGeometry(
    [[0.042, 0], [0.076, 0], [0.076, 0.032], [0.069, 0.04], [0.048, 0.04], [0.042, 0.033], [0.042, 0]].map(
      ([r, y]) => new Vector2(r, y),
    ),
    options.compact ? 20 : 28,
  ).rotateX(PI / 2);
  solid(
    merge([
      ...SOCKET_X.flatMap((x) => SOCKET_Y.map((y) => socket.clone().translate(x, y, 0))),
      ...SOCKET_X.map((x) => new BoxGeometry(0.024, 0.56, 0.016).translate(x, 0.22, 0.008)),
    ]),
    turned,
    plates[1].group,
  );
  socket.dispose();
  const sockets = SOCKET_X.flatMap((x) => SOCKET_Y.map((y) => [x, y] as const));
  const contacts = instanced(own(disc(0.026, 0.13, 16)), blue, sockets.length, plates[1].group);

  // Real-time and events: three queue channels with sliding pucks.
  solid(
    merge(CHANNELS.map((y) => new BoxGeometry(2.68, 0.148, 0.004).translate(0, y, 0.002))),
    dark,
    plates[2].group,
  );
  solid(
    merge(
      CHANNELS.flatMap((y) =>
        [-0.085, 0.085].map((offset) => new BoxGeometry(2.68, 0.022, 0.03).translate(0, y + offset, 0.015)),
      ),
    ),
    turned,
    plates[2].group,
  );
  const puck = own(disc(0.068, 0.05, 24));
  const messages = new Set([2, 5, 9]); // one in each channel is anodised blue
  const plain = instanced(puck, chrome, PUCKS.length - messages.size, plates[2].group);
  const coloured = instanced(puck, blue, messages.size, plates[2].group);

  // Data: a pin array.
  const pin = own(disc(0.044, 1, options.compact ? 10 : 14).translate(0, 0, 0.5));
  const pins = instanced(pin, pinMetal, DATA_PINS.length, plates[3].group);
  const noise = random(5);
  const pinHeights = DATA_PINS.map(([x, y]) => ({
    rest: 0.024 + noise() * 0.03,
    active: 0.05 + 0.14 * (0.5 + 0.5 * Math.sin(x * 2.6 + y * 1.4)) * (0.6 + noise() * 0.4),
  }));

  // Intelligence: an etched lattice whose nodes light.
  solid(
    merge(
      LINKS.map(([a, b]) => {
        const [x1, y1] = NODES[a];
        const [x2, y2] = NODES[b];
        return new BoxGeometry(Math.hypot(x2 - x1, y2 - y1), 0.01, 0.008)
          .rotateZ(Math.atan2(y2 - y1, x2 - x1))
          .translate((x1 + x2) / 2, (y1 + y2) / 2, 0.004);
      }),
    ),
    dark,
    plates[4].group,
  );
  const nodes = instanced(own(disc(0.058, 0.042, 24)), node, NODES.length, plates[4].group);
  NODES.forEach(([x, y], i) => place(nodes, i, x, y, 0.021));

  // The request: a thin conduit, a bead on it, and the light it carries.
  const conduit = new Mesh(own(disc(0.007, 1, 8)), wire);
  const bead = new Mesh(own(new SphereGeometry(0.048, 24, 16)), signal);
  const glow = new PointLight("#8f9dff", 0, 2.6, 2);
  assembly.add(conduit, bead, glow);

  /* ---------------------------------------------------------------- floor */
  const shadowCanvas = makeCanvas(128);
  const paint = shadowCanvas.getContext("2d") as CanvasRenderingContext2D | null;
  if (paint) {
    const gradient = paint.createRadialGradient(64, 64, 4, 64, 64, 62);
    gradient.addColorStop(0, "rgba(0,0,0,0.85)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, 128, 128);
  }
  const floor = new Mesh(
    own(new PlaneGeometry(1, 1).rotateX(-PI / 2)),
    own(new MeshBasicMaterial({ map: own(new CanvasTexture(shadowCanvas)), transparent: true, depthWrite: false })),
  );
  floor.position.y = -1.45;
  scene.add(floor);

  /* --------------------------------------------------------------- lights */
  const key = new DirectionalLight("#fff4e6", 1.6);
  key.position.set(3, 4.5, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.4, bottom: -3.4, near: 1, far: 20 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key);
  // Reaches into the windows from the viewer's side; no shadows of its own.
  const fill = new DirectionalLight("#dfe5ff", 0.3);
  fill.position.set(-4, 1, 6);
  scene.add(fill);

  /* ---------------------------------------------------------------- state */
  let frames: Frames | null = null;
  let target = 0;
  let progress = 0;
  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  let visible = true;
  let disposed = false;
  let lost = false;
  let request = 0;
  let previous = 0;
  let shadowStamp = "";
  const eye = new Matrix4();
  const tiltMatrix = new Matrix4();
  const vector = new Vector3();
  const anchors: Anchor[] = THICKNESS.map(() => ({ x: 0, y: 0, lead: 0 }));
  const corner = { x: 0, y: 0 };

  const toScreen = (point: Vector3, out: { x: number; y: number }) => {
    if (!frames) return;
    point.project(camera);
    out.x = ((point.x + 1) / 2) * frames.width;
    out.y = ((1 - point.y) / 2) * frames.height;
  };

  const apply = (p: number, seconds: number) => {
    if (!frames) return;
    const { width, height } = frames;
    const portrait = width / height < 0.9;
    const turn = win(p, 0.08, 0.5);

    /* Gaps open front to back; the plate the request is in gets extra room. */
    const spread = portrait ? 0.7 : 1.02;
    const gaps = [0, 1, 2, 3].map((i) => REST_GAP + spread * win(p, 0.1 + 0.035 * i, 0.42 + 0.035 * i));
    for (let layer = 1; layer < 5; layer++) {
      const at = ARRIVAL[layer];
      const focus = win(p, at - 0.05, at - 0.012) * (1 - win(p, at + 0.022, at + 0.06));
      for (let g = 0; g < 4; g++) gaps[g] += focus * (g === layer - 1 ? 0.36 : -0.12);
    }
    const faces = frontFaces(gaps);
    plates.forEach((plate, i) => (plate.group.position.z = faces[i]));

    /* Camera: square on at rest, orbiting as the layers separate. */
    const azimuth = rad(portrait ? 0 : 50) * turn;
    const elevation = rad(portrait ? 10 : 17) * turn;
    const tilt = portrait ? -rad(56) * turn : 0;
    camera.position.set(
      D * Math.sin(azimuth) * Math.cos(elevation),
      D * Math.sin(elevation),
      D * Math.cos(azimuth) * Math.cos(elevation),
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    // Frame the assembly: the same "fit inside the box" rule the SVG uses.
    tiltMatrix.makeRotationX(tilt);
    eye.copy(camera.matrixWorldInverse).multiply(tiltMatrix);
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    plates.forEach((plate, i) => {
      for (const x of [-PLATE.halfW, PLATE.halfW]) {
        for (const y of [-PLATE.halfH, PLATE.halfH]) {
          for (const z of [faces[i], faces[i] - plate.thickness]) {
            vector.set(x, y, z).applyMatrix4(eye);
            const u = vector.x / -vector.z;
            const v = vector.y / -vector.z;
            minU = Math.min(minU, u);
            maxU = Math.max(maxU, u);
            minV = Math.min(minV, v);
            maxV = Math.max(maxV, v);
          }
        }
      }
    });
    const fit = (box: Box) => {
      const scale = Math.min(box.w / (maxU - minU), box.h / (maxV - minV));
      return {
        scale,
        dx: box.x + box.w / 2 - (width / 2 + ((minU + maxU) / 2) * scale),
        dy: box.y + box.h / 2 - (height / 2 - ((minV + maxV) / 2) * scale),
      };
    };
    const a = fit(frames.rest);
    const b = fit(frames.exploded);
    const scale = Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), turn));
    camera.fov = (2 * Math.atan(height / 2 / scale) * 180) / PI;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, -lerp(a.dx, b.dx, turn), -lerp(a.dy, b.dy, turn), width, height);

    /* The pointer tilts the part a few degrees and slides the highlights. */
    assembly.rotation.set(tilt + pointer.y * rad(3.5), pointer.x * rad(5), 0);
    const drift = p < 0.06 ? Math.sin(seconds * 0.35) * 0.16 : 0;
    scene.environmentRotation.set(pointer.y * 0.12, pointer.x * 0.45 + drift, 0);

    /* Each mechanism moves once, as the request reaches it. */
    const m = ARRIVAL.map((at) => win(p, at - 0.028, at + 0.04));
    dial.rotation.z = -pointer.x * 0.6 - m[0] * PI;
    sockets.forEach(([x, y], i) => {
      const own = clamp(m[1] * 1.6 - (i % 5) * 0.12);
      place(contacts, i, x, y, -0.03 + own * 0.1);
    });
    contacts.instanceMatrix.needsUpdate = true;
    let plainIndex = 0;
    let colouredIndex = 0;
    PUCKS.forEach(([x, channel], i) => {
      const moved = clamp(x + m[2] * (channel === 1 ? -0.34 : 0.3), -1.26, 1.26);
      const mesh = messages.has(i) ? coloured : plain;
      const index = messages.has(i) ? colouredIndex++ : plainIndex++;
      place(mesh, index, moved, CHANNELS[channel], 0.028);
    });
    plain.instanceMatrix.needsUpdate = true;
    coloured.instanceMatrix.needsUpdate = true;
    DATA_PINS.forEach(([x, y], i) => {
      place(pins, i, x, y, 0, lerp(pinHeights[i].rest, pinHeights[i].active, m[3]));
    });
    pins.instanceMatrix.needsUpdate = true;
    node.emissiveIntensity = m[4] * 1.6;
    bands.forEach((band, i) => {
      band.emissiveIntensity = clamp(1 - Math.abs(p - ARRIVAL[i]) / 0.035) * 3;
    });

    /* The request itself. */
    const front = faces[0];
    const back = faces[4];
    wire.opacity = 0.55 * win(p, 0.3, 0.46);
    conduit.visible = wire.opacity > 0.01;
    conduit.position.set(CONDUIT.x, CONDUIT.y, (front - plates[0].thickness + back) / 2);
    conduit.scale.z = Math.max(0.01, front - plates[0].thickness - back);
    const travelling = p > 0.53 && p < 0.815;
    let z = front + 0.3;
    if (p >= ARRIVAL[0]) {
      const next = ARRIVAL.findIndex((at) => p < at);
      if (next === -1) z = back + 0.06;
      else z = lerp(faces[next - 1], faces[next], (p - ARRIVAL[next - 1]) / (ARRIVAL[next] - ARRIVAL[next - 1])) + 0.06;
    }
    bead.visible = travelling;
    bead.position.set(CONDUIT.x, CONDUIT.y, z);
    glow.position.copy(bead.position).z += 0.12;
    glow.intensity = travelling ? 1.6 : 0;

    floor.scale.set(4.4 + turn, 1, 1.2 + turn * 3.4);

    // Shadows are redrawn only when something that casts one has moved.
    const stamp = `${p.toFixed(4)}|${pointer.x.toFixed(3)}|${pointer.y.toFixed(3)}`;
    if (stamp !== shadowStamp) {
      shadowStamp = stamp;
      renderer.shadowMap.needsUpdate = true;
    }

    /* Labels sit in two straight bands, above and below the whole assembly. */
    assembly.updateMatrixWorld();
    let top = Infinity;
    let bottom = -Infinity;
    for (const plate of plates) {
      for (const x of [-PLATE.halfW, PLATE.halfW]) {
        for (const y of [-PLATE.halfH, PLATE.halfH]) {
          for (const z of [0, -plate.thickness]) {
            toScreen(vector.set(x, y, z).applyMatrix4(plate.group.matrixWorld), corner);
            top = Math.min(top, corner.y);
            bottom = Math.max(bottom, corner.y);
          }
        }
      }
    }
    plates.forEach((plate, i) => {
      const below = i % 2 === 1;
      vector.set(PLATE.halfW * 0.55, below ? -PLATE.halfH : PLATE.halfH, below ? -plate.thickness : 0);
      toScreen(vector.applyMatrix4(plate.group.matrixWorld), corner);
      anchors[i].x = corner.x;
      anchors[i].y = below ? bottom : top;
      anchors[i].lead = Math.abs(anchors[i].y - corner.y);
    });
  };

  const frame = (now: number) => {
    request = 0;
    if (disposed || lost || !frames) return;
    const dt = previous ? Math.min((now - previous) / 1000, 1 / 30) : 1 / 60;
    previous = now;
    progress = damp(progress, target, 10, dt);
    pointer.x = damp(pointer.x, pointerTarget.x, 4, dt);
    pointer.y = damp(pointer.y, pointerTarget.y, 4, dt);
    const settled =
      Math.abs(progress - target) < 0.0004 && pointer.distanceTo(pointerTarget) < 0.002;
    if (settled) {
      progress = target;
      pointer.copy(pointerTarget);
    }
    apply(progress, now / 1000);
    renderer.render(scene, camera);
    options.onFrame(anchors, progress);
    if (!settled) invalidate();
  };

  function invalidate() {
    if (!request && visible && !disposed && !lost) request = requestAnimationFrame(frame);
  }

  // A slow drift of the studio lights while the hero rests, on desktop only.
  const idle = options.finePointer
    ? self.setInterval(() => {
        // In a worker there is no document, and hidden tabs get no frames anyway.
        if (target < 0.04 && !(typeof document !== "undefined" && document.hidden)) invalidate();
      }, 50)
    : 0;

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    options.onContext(true);
  };
  const onRestored = () => {
    lost = false;
    environment.dispose();
    environment = createStudioEnvironment(renderer);
    scene.environment = environment.texture;
    shadowStamp = "";
    options.onContext(false);
    invalidate();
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

    setFrames(next) {
      frames = next;
      const limit = options.compact ? 1.5 : 1.75;
      const area = Math.sqrt(3.7e6 / Math.max(1, next.width * next.height));
      renderer.setPixelRatio(Math.min(next.dpr, limit, Math.max(1, area)));
      renderer.setSize(next.width, next.height, false);
      if (!compiling) {
        // Compile shaders off the main path, then draw the first frame.
        compiling = true;
        apply(progress, 0);
        renderer.compileAsync(scene, camera).then(() => {
          if (disposed) return;
          frame(performance.now());
          resolveReady();
        }, rejectReady);
        return;
      }
      shadowStamp = "";
      invalidate();
    },

    setProgress(value, immediate) {
      target = clamp(value);
      if (immediate) progress = target;
      invalidate();
    },

    setPointer(x, y) {
      pointerTarget.set(x, y);
      invalidate();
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
      self.clearInterval(idle);
      events.removeEventListener("webglcontextlost", onLost);
      events.removeEventListener("webglcontextrestored", onRestored);
      owned.forEach((resource) => resource.dispose());
      environment.dispose();
      key.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
