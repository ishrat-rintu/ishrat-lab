"use client";

import { useState, type ReactNode } from "react";
import { LAYERS, type LayerId } from "@/content/layers";
import styles from "./work.module.css";

interface Row {
  title: string;
  description: string;
  stack: string;
  builtAt?: string;
  layers: LayerId[];
  key: ReactNode;
  links: ReactNode;
}

interface MoreWorkProps {
  heading: string;
  text: string;
  rows: Row[];
}

/** The rest of the projects as a ledger, filterable by the five layers. */
export default function MoreWork({ heading, text, rows }: MoreWorkProps) {
  const [filter, setFilter] = useState<LayerId | null>(null);
  const used = LAYERS.filter((layer) => rows.some((row) => row.layers.includes(layer.id)));
  const matches = (row: Row) => !filter || row.layers.includes(filter);
  const count = rows.filter(matches).length;

  return (
    <div className={`wrap ${styles.more}`}>
      <div className={styles.moreHead}>
        <h3 className="heading-section">{heading}</h3>
        <p>{text}</p>
      </div>

      <div className={styles.filters} role="group" aria-label="Highlight projects by layer">
        <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)}>
          All
        </button>
        {used.map((layer) => (
          <button
            key={layer.id}
            type="button"
            aria-pressed={filter === layer.id}
            onClick={() => setFilter(filter === layer.id ? null : layer.id)}
          >
            {layer.name}
          </button>
        ))}
        <p className="note" aria-live="polite">
          {filter
            ? `${count} of ${rows.length} projects use ${LAYERS.find((layer) => layer.id === filter)?.phrase}`
            : `${rows.length} projects`}
        </p>
      </div>

      <ul className={styles.ledger}>
        {rows.map((row) => (
          <li key={row.title} data-dim={!matches(row)}>
            <div className={styles.rowName}>
              <h4>{row.title}</h4>
              {row.key}
              {row.builtAt ? <p className="note">Built at {row.builtAt}</p> : null}
            </div>
            <p className={styles.rowText}>{row.description}</p>
            <p className={`note ${styles.rowStack}`}>{row.stack}</p>
            <div className={styles.rowLinks}>{row.links}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
