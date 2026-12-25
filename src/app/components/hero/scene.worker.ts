/* The hero scene off the main thread. mount.ts is the other half. */
import type { FromScene, ToScene } from "./protocol";
import { createHeroScene, type HeroScene } from "./scene";

const port = self as unknown as {
  onmessage: ((event: MessageEvent<ToScene>) => void) | null;
  postMessage(message: FromScene): void;
};

let scene: HeroScene | null = null;

port.onmessage = ({ data }) => {
  if (data.type === "build") {
    try {
      if (typeof requestAnimationFrame !== "function") throw new Error("No animation frames in workers");
      scene = createHeroScene(data.canvas, {
        compact: data.compact,
        finePointer: data.finePointer,
        onFrame: (anchors, progress) => port.postMessage({ type: "frame", anchors, progress }),
        onContext: (lost) => port.postMessage({ type: "context", lost }),
      });
      scene.ready.then(
        () => port.postMessage({ type: "ready" }),
        (error) => port.postMessage({ type: "failed", reason: String(error) }),
      );
      port.postMessage({ type: "built" });
    } catch (error) {
      port.postMessage({ type: "failed", reason: String(error) });
    }
  } else if (data.type === "frames") scene?.setFrames(data.frames);
  else if (data.type === "progress") scene?.setProgress(data.value, data.immediate);
  else if (data.type === "pointer") scene?.setPointer(data.x, data.y);
  else if (data.type === "visible") scene?.setVisible(data.value);
};
