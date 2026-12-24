/**
 * The five layers of a product: the idea the whole site is built around. The
 * hero takes them apart, and every project is keyed against them.
 */
export const LAYERS = [
  { id: "interface", name: "Interface", phrase: "interface", tools: ["React", "Next.js"] },
  { id: "api", name: "API", phrase: "API", tools: ["Node.js", "NestJS", "REST"] },
  { id: "events", name: "Real-time and events", phrase: "real-time and events", tools: ["Socket.IO", "RabbitMQ"] },
  { id: "data", name: "Data", phrase: "data", tools: ["MongoDB", "PostgreSQL", "MySQL"] },
  { id: "intelligence", name: "Intelligence", phrase: "intelligence", tools: ["TensorFlow", "PyTorch", "OpenAI"] },
] as const;

export type LayerId = (typeof LAYERS)[number]["id"];

// Keys are the technology names used in data.ts.
const TECHNOLOGY_LAYER: Record<string, LayerId> = {
  React: "interface",
  "Next.js": "interface",
  "React Router": "interface",
  Angular: "interface",
  HTML: "interface",
  CSS: "interface",
  "Tailwind CSS": "interface",
  daisyUI: "interface",
  "TanStack Query": "interface",
  Recharts: "interface",
  PyOpenGL: "interface",
  "Node.js": "api",
  Express: "api",
  "Express.js": "api",
  NestJS: "api",
  Flask: "api",
  JWT: "api",
  Stripe: "api",
  "Socket.IO": "events",
  RabbitMQ: "events",
  MongoDB: "data",
  MySQL: "data",
  PostgreSQL: "data",
  Firebase: "data",
  "Machine Learning": "intelligence",
  "AI Integration": "intelligence",
  "Deep Learning": "intelligence",
  "Image Segmentation": "intelligence",
  TensorFlow: "intelligence",
  PyTorch: "intelligence",
  "Scikit-learn": "intelligence",
  OpenAI: "intelligence",
  "U-Net": "intelligence",
};

/** Layers a project touched, in stack order. */
export function layersFor(technologies: readonly string[]): LayerId[] {
  const used = new Set<LayerId>();
  for (const technology of technologies) {
    const layer = TECHNOLOGY_LAYER[technology];
    if (layer) used.add(layer);
  }
  return LAYERS.map((layer) => layer.id).filter((id) => used.has(id));
}
