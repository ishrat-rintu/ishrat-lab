/**
 * The experiments in the Playground, in the order they are offered. To add one:
 * add an entry here and its component to VIEWS in components/playground.
 */
export const EXPERIMENTS = [
  {
    id: "particles",
    name: "Particle field",
    text: "A hundred particles that follow, flee or circle your pointer.",
  },
  {
    id: "pins",
    name: "Pin field",
    text: "Type a word and a bed of 3D pins raises it.",
  },
  {
    id: "inspection",
    name: "Inspection demo",
    text: "Find flaws on a drawn part: threshold the image, group the dark pixels, ignore the four holes the design expects, flag the rest.",
  },
] as const;

export type ExperimentId = (typeof EXPERIMENTS)[number]["id"];
