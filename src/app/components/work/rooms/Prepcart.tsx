import { LAYERS, layersFor } from "@/content/layers";
import { getFeatured } from "@/content/work";
import RoomHeader, { RoomNotes } from "../RoomHeader";
import room from "../room.module.css";
import styles from "./prepcart.module.css";

export default function Prepcart() {
  const entry = getFeatured("prepcart");
  // The parts list is the project's own stack, sorted into the five layers.
  const parts = LAYERS.map((layer) => ({
    ...layer,
    tools: entry.project.technologies
      .filter((tool) => tool !== "AI Integration" && layersFor([tool])[0] === layer.id)
      .join(", "),
  }));

  return (
    <article id={entry.slug} className={room.room} aria-labelledby={`${entry.slug}-title`}>
      <div className="wrap">
        <RoomHeader entry={entry} />

        <ul className={styles.parts} aria-label="Parts by layer">
          {parts.map((part) => (
            <li key={part.id} data-used={Boolean(part.tools)} data-reveal="rise">
              <span className={styles.bar} aria-hidden="true" />
              <span className={styles.layer}>{part.name}</span>
              <span className={styles.tool}>{part.tools || "Not used"}</span>
            </li>
          ))}
        </ul>
        <p className="note">No live demo is linked.</p>

        <RoomNotes entry={entry} />
      </div>
    </article>
  );
}
