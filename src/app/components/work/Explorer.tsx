"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Plus } from "lucide-react";
import { lightLayers } from "@/app/components/world/events";
import { LAYERS, type LayerId } from "@/content/layers";
import styles from "./explorer.module.css";

export interface ExplorerProject {
  slug: string;
  title: string;
  /** Used in the closed group's preview when the title is too long for it. */
  short?: string;
  line: string;
  layers: LayerId[];
  layerKey: ReactNode;
  /** Server-rendered detail. Without one the row is not a button. */
  panel: ReactNode | null;
}

export interface ExplorerCategory {
  id: string;
  title: string;
  note: string;
  projects: ExplorerProject[];
}

/** Content below has moved: scroll animations need to measure again. */
const announceLayout = () => document.dispatchEvent(new Event("layoutchange"));

/** Closing a panel higher up must not move the button that was just pressed. */
function holdStill(anchor: Element, change: () => void) {
  const before = anchor.getBoundingClientRect().top;
  flushSync(change);
  const moved = anchor.getBoundingClientRect().top - before;
  if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: "instant" });
  announceLayout();
}

const setHash = (id: string) =>
  window.history.replaceState(null, "", id ? `#${id}` : window.location.pathname + window.location.search);

/** Four groups; open one, then a project. One project is open at a time. */
export default function Explorer({ categories }: { categories: ExplorerCategory[] }) {
  const [open, setOpen] = useState<string[]>([]);
  const [selected, setSelected] = useState("");
  const [filter, setFilter] = useState<LayerId | null>(null);

  // /#ocmp or /#work-research opens the matching group and project.
  useEffect(() => {
    let frame = 0;
    const reveal = () => {
      const id = window.location.hash.slice(1);
      const category = categories.find((c) => c.id === id || c.projects.some((p) => p.slug === id));
      if (!category) return;
      flushSync(() => {
        setOpen((current) => (current.includes(category.id) ? current : [...current, category.id]));
        if (id !== category.id) setSelected(id);
      });
      announceLayout();
      // Scroll once the scroll animations have re-measured, so neither undoes the other.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
      });
    };
    frame = requestAnimationFrame(reveal);
    window.addEventListener("hashchange", reveal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", reveal);
    };
  }, [categories]);

  const everything = categories.flatMap((category) => category.projects);

  // The space lights the layers of the open project, or of the chosen filter.
  useEffect(() => {
    const chosen = categories.flatMap((category) => category.projects).find((p) => p.slug === selected);
    lightLayers("work", chosen ? chosen.layers : filter ? [filter] : []);
  }, [categories, selected, filter]);
  const used = LAYERS.filter((layer) => everything.some((p) => p.layers.includes(layer.id)));
  const matches = (project: ExplorerProject) => !filter || project.layers.includes(filter);

  const toggleCategory = (id: string, anchor: Element) => {
    holdStill(anchor, () =>
      setOpen((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])),
    );
  };

  const toggleProject = (slug: string, anchor: Element) => {
    const next = selected === slug ? "" : slug;
    holdStill(anchor, () => setSelected(next));
    setHash(next);
  };

  return (
    <>
      <div className={`wrap ${styles.filters}`} role="group" aria-label="Highlight projects by layer">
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
            ? `${everything.filter(matches).length} of ${everything.length} projects use ${LAYERS.find((layer) => layer.id === filter)?.phrase}`
            : `${everything.length} projects`}
        </p>
      </div>

      <ul className={styles.categories}>
        {categories.map((category) => {
          const isOpen = open.includes(category.id);
          const total = category.projects.length;
          const count = category.projects.filter(matches).length;
          return (
            <li key={category.id} id={category.id} className={styles.category}>
              <div className={`wrap ${styles.categoryRow}`}>
                <h3 className={styles.categoryTitle}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`${category.id}-list`}
                    onClick={(event) => toggleCategory(category.id, event.currentTarget)}
                  >
                    {category.title}
                    <span className="sr-only">
                      , {filter ? `${count} of ${total}` : total} projects
                    </span>
                  </button>
                </h3>
                <p className={styles.preview}>
                  {category.projects.map((project, index) => (
                    <Fragment key={project.slug}>
                      <span data-dim={!matches(project)}>{project.short ?? project.title}</span>
                      {index < total - 1 ? ", " : ""}
                    </Fragment>
                  ))}
                </p>
                <span className={styles.count} aria-hidden="true">
                  {filter ? `${count} / ${total}` : total}
                  <Plus size={20} data-open={isOpen} />
                </span>
              </div>

              <div id={`${category.id}-list`} className={styles.body} hidden={!isOpen}>
                <p className={`wrap note ${styles.categoryNote}`}>{category.note}</p>
                <ul className={styles.projects}>
                  {category.projects.map((project) => {
                    const isSelected = selected === project.slug && project.panel !== null;
                    return (
                      <li key={project.slug} id={project.slug} className={styles.project}>
                        <div
                          className={`wrap ${styles.projectRow}`}
                          data-dim={!matches(project)}
                          data-static={project.panel === null}
                        >
                          <h4 className={styles.projectTitle}>
                            {project.panel ? (
                              <button
                                type="button"
                                aria-expanded={isSelected}
                                aria-controls={`${project.slug}-panel`}
                                onClick={(event) => toggleProject(project.slug, event.currentTarget)}
                              >
                                {project.title}
                              </button>
                            ) : (
                              project.title
                            )}
                          </h4>
                          <p className={styles.line}>{project.line}</p>
                          <span className={styles.key}>{project.layerKey}</span>
                          {project.panel ? (
                            <Plus size={18} className={styles.toggle} data-open={isSelected} aria-hidden="true" />
                          ) : null}
                        </div>
                        {project.panel ? (
                          <div id={`${project.slug}-panel`} className={styles.panel} hidden={!isSelected}>
                            {project.panel}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
