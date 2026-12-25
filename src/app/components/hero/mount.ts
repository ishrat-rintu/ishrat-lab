/*
 * Puts the hero scene on the page. It runs in a worker, so building it never
 * holds up the page; browsers that cannot hand a canvas to a worker (or draw
 * WebGL there) build it on the main thread instead.
 */
import type { FromScene, ToScene } from "./protocol";
import type { HeroScene, SceneOptions } from "./scene";

export async function mountHeroScene(host: HTMLElement, options: SceneOptions): Promise<HeroScene> {
  if (typeof Worker === "function" && "transferControlToOffscreen" in HTMLCanvasElement.prototype) {
    try {
      return await inWorker(host, options);
    } catch (error) {
      console.warn("3D hero drawing on the main thread:", error);
    }
  }
  return onPage(host, options);
}

function addCanvas(host: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  return canvas;
}

async function onPage(host: HTMLElement, options: SceneOptions): Promise<HeroScene> {
  const { createHeroScene } = await import("./scene");
  const canvas = addCanvas(host);
  try {
    const scene = createHeroScene(canvas, options);
    return {
      ...scene,
      dispose() {
        scene.dispose();
        canvas.remove();
      },
    };
  } catch (error) {
    canvas.remove();
    throw error;
  }
}

function inWorker(host: HTMLElement, { compact, finePointer, onFrame, onContext }: SceneOptions) {
  return new Promise<HeroScene>((resolve, reject) => {
    const worker = new Worker(new URL("./scene.worker.ts", import.meta.url), { type: "module" });
    const canvas = addCanvas(host);
    const send = (message: ToScene, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
    let built = false;
    let isReady = () => {};
    let notReady: (reason: unknown) => void = () => {};
    const ready = new Promise<void>((done, failed) => {
      isReady = done;
      notReady = failed;
    });

    const dispose = () => {
      worker.terminate();
      canvas.remove();
    };
    const fail = (reason: unknown) => {
      dispose();
      if (!built) return reject(reason);
      notReady(reason);
      // Already on screen: bring the drawing back in its place.
      onContext(true);
    };

    const scene: HeroScene = {
      ready,
      setFrames: (frames) => send({ type: "frames", frames }),
      setProgress: (value, immediate) => send({ type: "progress", value, immediate }),
      setPointer: (x, y) => send({ type: "pointer", x, y }),
      setVisible: (value) => send({ type: "visible", value }),
      dispose,
    };

    worker.onerror = (event) => fail(event.message || "The worker did not start");
    worker.onmessage = ({ data }: MessageEvent<FromScene>) => {
      if (data.type === "built") {
        built = true;
        resolve(scene);
      } else if (data.type === "ready") isReady();
      else if (data.type === "failed") fail(data.reason);
      else if (data.type === "frame") onFrame(data.anchors, data.progress);
      else if (data.type === "context") onContext(data.lost);
    };

    try {
      const offscreen = canvas.transferControlToOffscreen();
      send({ type: "build", canvas: offscreen, compact, finePointer }, [offscreen]);
    } catch (error) {
      fail(error);
    }
  });
}
