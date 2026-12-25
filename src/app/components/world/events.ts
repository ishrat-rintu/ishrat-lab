/*
 * The few things other components and the space say to each other, over window
 * events, so neither has to import the other.
 */
import { LAYERS, type LayerId } from "@/content/layers";
import type { LitLayers } from "./scene";

/** Sent by World.tsx. `detail` is a WorldState. */
export const WORLD_STATE = "world:state";
export type WorldState = "live" | "lost" | "failed";

export const WORLD_LAYERS = "world:layers";

const lit: LitLayers = { work: 0, expertise: 0 };
export const litLayers = (): LitLayers => ({ ...lit });

/** Asks the space to light these layers while that section is behind the camera. */
export function lightLayers(section: keyof LitLayers, layers: readonly LayerId[]) {
  const mask = LAYERS.reduce((bits, layer, i) => (layers.includes(layer.id) ? bits | (1 << i) : bits), 0);
  if (lit[section] === mask) return;
  lit[section] = mask;
  window.dispatchEvent(new Event(WORLD_LAYERS));
}
