/*
 * The pin field in three.js: one instanced pin per cell. Frames are drawn only
 * while something is still moving, and everything created here is disposed.
 */
import {
  Color,
  CylinderGeometry,
  DirectionalLight,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { createStudioEnvironment } from "@/lib/three/studio";

export interface PinField {
  setCells(cells: Uint8Array): void;
  wave(): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

interface Options {
  cols: number;
  rows: number;
  /** Heights jump to their targets and there is no wave. */
  still: boolean;
  onContext(lost: boolean): void;
}

const LOW = 0.22;
const HIGH = 2.2;
const TILT = (34 * Math.PI) / 180;

export function createPinField(host: HTMLElement, { cols, rows, still, onContext }: Options): PinField {
  const count = cols * rows;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  host.append(canvas);
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  let environment = createStudioEnvironment(renderer);
  scene.environment = environment.texture;

  const camera = new PerspectiveCamera(18, 1, 10, 400);
  const distance = 120;
  camera.position.set(0, -Math.sin(TILT) * distance, Math.cos(TILT) * distance);
  camera.lookAt(0, 0, 0);

  const pinGeometry = new CylinderGeometry(0.36, 0.36, 1, 10).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const pinMaterial = new MeshStandardMaterial({ color: "#ffffff", metalness: 0.75, roughness: 0.38 });
  const pins = new InstancedMesh(pinGeometry, pinMaterial, count);
  pins.castShadow = true;
  pins.receiveShadow = true;
  pins.frustumCulled = false;
  scene.add(pins);

  const plateGeometry = new PlaneGeometry(cols + 2, rows + 2);
  const plateMaterial = new MeshStandardMaterial({ color: "#1b1e22", metalness: 0.6, roughness: 0.55 });
  const plate = new Mesh(plateGeometry, plateMaterial);
  plate.receiveShadow = true;
  scene.add(plate);

  const light = new DirectionalLight("#fff4e6", 2.2);
  light.position.set(-cols * 0.35, rows * 0.7, 30);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -cols * 0.62, right: cols * 0.62, top: rows, bottom: -rows, near: 1, far: 100 });
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.05;
  scene.add(light);

  const target = new Float32Array(count).fill(LOW);
  const height = new Float32Array(count).fill(LOW);
  const rest = new Color("#5b626b");
  const raised = new Color("#eceee9");
  const touched = new Color("#8f9dff");
  const colour = new Color();
  const placer = new Object3D();

  const pointer = new Vector2(1e6, 1e6);
  const ndc = new Vector2();
  const ray = new Raycaster();
  const floor = new Plane(new Vector3(0, 0, 1), -HIGH * 0.5);
  const hit = new Vector3();
  let waveStart = -1;
  let request = 0;
  let previous = 0;
  let visible = true;
  let lost = false;

  const xOf = (column: number) => column - (cols - 1) / 2;
  const yOf = (row: number) => (rows - 1) / 2 - row;

  const frame = (now: number) => {
    request = 0;
    if (lost) return;
    const dt = previous ? Math.min((now - previous) / 1000, 1 / 30) : 1 / 60;
    previous = now;
    const ease = still ? 1 : 1 - Math.exp(-9 * dt);
    const since = waveStart < 0 ? -1 : (now - waveStart) / 1000;
    if (since > 2.6) waveStart = -1;
    let moving = waveStart >= 0;

    for (let i = 0; i < count; i++) {
      const x = xOf(i % cols);
      const y = yOf(Math.floor(i / cols));
      // The fingertip pushes a soft dome up under the pointer.
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const press = Math.exp(-(dx * dx + dy * dy) / 9);
      let goal = target[i] + press * 1.5;
      if (waveStart >= 0) {
        const front = Math.hypot(x + cols / 2, y) - since * cols * 0.6;
        goal += Math.exp(-(front * front) / 14) * 2;
      }
      const next = height[i] + (goal - height[i]) * ease;
      if (Math.abs(goal - next) > 0.004) moving = true;
      height[i] = next;

      placer.position.set(x, y, 0);
      placer.scale.set(1, 1, Math.max(0.05, next));
      placer.updateMatrix();
      pins.setMatrixAt(i, placer.matrix);
      colour.copy(rest).lerp(raised, Math.min(1, Math.max(0, (next - LOW) / (HIGH - LOW))));
      if (press > 0.02) colour.lerp(touched, Math.min(1, press * 1.4));
      pins.setColorAt(i, colour);
    }
    pins.instanceMatrix.needsUpdate = true;
    if (pins.instanceColor) pins.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
    if (moving) invalidate();
  };

  function invalidate() {
    if (!request && visible && !lost) request = requestAnimationFrame(frame);
  }

  const resize = () => {
    const width = host.clientWidth;
    const tall = host.clientHeight;
    if (!width || !tall) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, tall, false);
    camera.aspect = width / tall;
    // Fit the plate by its near edge, which perspective makes the widest and lowest.
    const near = distance - ((rows + 2) / 2) * Math.sin(TILT);
    const across = (cols + 2) / 2 / near / camera.aspect;
    const down = (((rows + 2) / 2) * Math.cos(TILT)) / near;
    camera.fov = (2 * Math.atan(Math.max(across, down) * 1.02) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    previous = 0;
    invalidate();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  const onMove = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    ndc.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(floor, hit)) pointer.set(hit.x, hit.y);
    invalidate();
  };
  const onLeave = () => {
    pointer.set(1e6, 1e6);
    invalidate();
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointercancel", onLeave);

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    onContext(true);
  };
  const onRestored = () => {
    lost = false;
    environment.dispose();
    environment = createStudioEnvironment(renderer);
    scene.environment = environment.texture;
    onContext(false);
    invalidate();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    setCells(cells) {
      for (let i = 0; i < count; i++) target[i] = cells[i] ? HIGH : LOW;
      previous = 0;
      invalidate();
    },
    wave() {
      if (still) return;
      waveStart = performance.now();
      previous = 0;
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
      cancelAnimationFrame(request);
      observer.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      pinGeometry.dispose();
      pinMaterial.dispose();
      pins.dispose();
      plateGeometry.dispose();
      plateMaterial.dispose();
      environment.dispose();
      light.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
