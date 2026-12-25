/* The space off the main thread. mount.ts is the other half. */
import type { FromScene, ToScene } from "./protocol";
import { createWorldScene, type WorldScene } from "./scene";

const port = self as unknown as {
  onmessage: ((event: MessageEvent<ToScene>) => void) | null;
  postMessage(message: FromScene): void;
};

let scene: WorldScene | null = null;

port.onmessage = ({ data }) => {
  if (data.type === "build") {
    try {
      if (typeof requestAnimationFrame !== "function") throw new Error("No animation frames in workers");
      scene = createWorldScene(data.canvas, {
        compact: data.compact,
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
  } else if (data.type === "layout") scene?.setLayout(data.layout);
  else if (data.type === "pose") scene?.setPose(data.pose, data.immediate);
  else if (data.type === "pointer") scene?.setPointer(data.x, data.y);
  else if (data.type === "layers") scene?.setLayers(data.lit);
  else if (data.type === "visible") scene?.setVisible(data.value);
};
