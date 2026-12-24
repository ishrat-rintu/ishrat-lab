import { Plus } from "lucide-react";
import styles from "./ui.module.css";

export interface BuildNote {
  label: string;
  text: string | string[];
}

/**
 * A project breakdown. A native <details>, so it needs no JavaScript, is
 * keyboard operable and its text is in the HTML that search engines read.
 */
export default function BuildNotes({ title, notes }: { title: string; notes: BuildNote[] }) {
  if (!notes.length) return null;

  return (
    <details className={styles.notes}>
      <summary>
        <span>
          Read the build notes<span className="sr-only"> for {title}</span>
        </span>
        <Plus size={18} aria-hidden="true" />
      </summary>
      <dl>
        {notes.map((note) => (
          <div key={note.label}>
            <dt>{note.label}</dt>
            <dd>
              {Array.isArray(note.text) ? (
                <ul>
                  {note.text.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ) : (
                note.text
              )}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
