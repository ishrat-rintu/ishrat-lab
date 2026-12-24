import BuildNotes from "@/app/components/ui/BuildNotes";
import LayerKey from "@/app/components/ui/LayerKey";
import ProjectLinks from "@/app/components/ui/ProjectLinks";
import type { FeaturedProject } from "@/content/work";
import styles from "./room.module.css";

interface RoomHeaderProps {
  entry: FeaturedProject;
  liveLabel?: string;
  /** Extra title class for a room that sets its title differently. */
  titleClassName?: string;
  /** Keeps title and facts in one narrow column beside the imagery. */
  stacked?: boolean;
}

/**
 * The same facts, in the same order, for every project room: name, summary,
 * layers, employer, links. Each room composes its own imagery around it.
 */
export default function RoomHeader({ entry, liveLabel, titleClassName, stacked }: RoomHeaderProps) {
  return (
    <header className={stacked ? styles.stacked : styles.header}>
      {/* The list above already has a heading for this project; this is its display setting. */}
      <p id={`${entry.slug}-title`} className={[styles.title, titleClassName].filter(Boolean).join(" ")} data-reveal="lines">
        {entry.title}
      </p>
      <div className={styles.facts}>
        <p className="lead">{entry.summary}</p>
        <LayerKey used={entry.layers} />
        {entry.project.builtAt ? <p className="note">Built at {entry.project.builtAt}</p> : null}
        <ProjectLinks project={entry.project} liveLabel={liveLabel} />
      </div>
    </header>
  );
}

/** The expandable breakdown, placed after a room's imagery. */
export function RoomNotes({ entry }: { entry: FeaturedProject }) {
  return (
    <div className={styles.notes}>
      <BuildNotes title={entry.title} notes={entry.notes} />
    </div>
  );
}
