/* Messages between mount.ts on the page and scene.worker.ts. */
import type { WorldLayout, WorldPose } from "./journey";
import type { LitLayers } from "./scene";

export type ToScene =
  | { type: "build"; canvas: OffscreenCanvas; compact: boolean }
  | { type: "layout"; layout: WorldLayout }
  | { type: "pose"; pose: WorldPose; immediate?: boolean }
  | { type: "pointer"; x: number; y: number }
  | { type: "layers"; lit: LitLayers }
  | { type: "visible"; value: boolean };

export type FromScene =
  | { type: "built" }
  | { type: "ready" }
  | { type: "failed"; reason: string }
  | { type: "context"; lost: boolean };
