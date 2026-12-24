import { LAYERS, type LayerId } from "@/content/layers";
import styles from "./ui.module.css";

interface LayerKeyProps {
  used: readonly LayerId[];
  /** "visible" prints the sentence beside the bars; "hidden" keeps it for screen readers. */
  caption?: "visible" | "hidden";
  size?: "sm" | "lg";
}

/** The assembly seen side on: which of the five layers a piece of work touched. */
export default function LayerKey({ used, caption = "visible", size = "sm" }: LayerKeyProps) {
  if (!used.length) return null;
  const names = LAYERS.filter((layer) => used.includes(layer.id)).map((layer) => layer.phrase);
  const list =
    names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];

  return (
    <span className={styles.layerKey} data-size={size}>
      <span className={styles.bars} aria-hidden="true">
        {LAYERS.map((layer) => (
          <span key={layer.id} data-used={used.includes(layer.id)} />
        ))}
      </span>
      <span className={caption === "hidden" ? "sr-only" : "note"}>Uses {list}</span>
    </span>
  );
}
