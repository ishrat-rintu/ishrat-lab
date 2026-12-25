/* Messages between mount.ts on the page and scene.worker.ts. */
import type { Anchor, Frames, SceneOptions } from "./scene";

export type ToScene =
  | ({ type: "build"; canvas: OffscreenCanvas } & Pick<SceneOptions, "compact" | "finePointer">)
  | { type: "frames"; frames: Frames }
  | { type: "progress"; value: number; immediate?: boolean }
  | { type: "pointer"; x: number; y: number }
  | { type: "visible"; value: boolean };

export type FromScene =
  | { type: "built" }
  | { type: "ready" }
  | { type: "failed"; reason: string }
  | { type: "frame"; anchors: Anchor[]; progress: number }
  | { type: "context"; lost: boolean };
