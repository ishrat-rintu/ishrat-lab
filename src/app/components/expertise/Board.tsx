"use client";

import { useEffect, useState } from "react";
import { lightLayers } from "@/app/components/world/events";
import { layersFor } from "@/content/layers";
import styles from "./expertise.module.css";

export interface Category {
  name: string;
  items: { name: string; projects: string[] }[];
}

/** Choosing a technology lights the projects that list it. */
interface BoardProps {
  categories: Category[];
  projects: { title: string; slug: string }[];
}

export default function Board({ categories, projects }: BoardProps) {
  const [chosen, setChosen] = useState<{ category: string; name: string } | null>(null);
  const active = categories
    .find((category) => category.name === chosen?.category)
    ?.items.find((item) => item.name === chosen?.name);
  const count = active?.projects.length ?? 0;

  useEffect(() => {
    lightLayers("expertise", chosen ? layersFor([chosen.name]) : []);
  }, [chosen]);
  const summary = active ? `${active.name}: used in ${count} ${count === 1 ? "project" : "projects"}` : "";

  return (
    <div className={styles.board}>
      <div className={styles.categories}>
        {categories.map((category) => (
          <div key={category.name} className={styles.category}>
            <h3>{category.name}</h3>
            <div>
              <ul>
                {category.items.map((item) => {
                  const pressed = chosen?.category === category.name && chosen.name === item.name;
                  return (
                    <li key={item.name}>
                      {item.projects.length ? (
                        <button
                          type="button"
                          aria-pressed={pressed}
                          onClick={() => setChosen(pressed ? null : { category: category.name, name: item.name })}
                        >
                          {item.name}
                        </button>
                      ) : (
                        <span>{item.name}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {/* On narrow screens the answer appears right under the question. */}
              {active && chosen?.category === category.name ? (
                <p className={styles.inline}>
                  Used in {active.projects.join(", ")}.
                </p>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.projects} role="group" aria-label="Projects">
        <p className={styles.summary} aria-live="polite">
          {summary || `${projects.length} projects`}
        </p>
        <ul>
          {projects.map((project) => (
            <li
              key={project.slug}
              data-state={active ? (active.projects.includes(project.title) ? "on" : "off") : undefined}
            >
              <a href={`#${project.slug}`}>{project.title}</a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
