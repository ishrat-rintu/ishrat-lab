import LayerKey from "@/app/components/ui/LayerKey";
import ProjectLinks from "@/app/components/ui/ProjectLinks";
import { layersFor } from "@/content/layers";
import type { Project, Thesis } from "@/types";
import styles from "./explorer.module.css";

/** For projects without a layout of their own. */
export default function ProjectDetail({ project }: { project: Project }) {
  return (
    <div className={`wrap ${styles.detail}`}>
      <div className={styles.about}>
        <p className="lead">{project.description}</p>
        {project.builtAt ? <p className="note">Built at {project.builtAt}</p> : null}
        <ProjectLinks
          project={project}
          liveLabel={project.liveLink?.includes("youtu") ? "Watch demo video" : undefined}
        />
      </div>
      <div className={styles.facts}>
        {project.highlights ? (
          <ul className={styles.highlights}>
            {project.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
        ) : null}
        <LayerKey used={layersFor(project.technologies)} />
        <p className="note">{project.technologies.join(", ")}</p>
      </div>
    </div>
  );
}

const thesisFacts = (thesis: Thesis) =>
  [
    { term: "Method", value: thesis.method },
    { term: "Hardware", value: thesis.hardware?.join(", ") },
    { term: "Models", value: thesis.models?.join(", ") },
    { term: "Results", value: thesis.results },
  ].filter((fact) => fact.value);

/** True once any detail has been added to the thesis in data.ts. */
export const hasThesisDetail = (thesis: Thesis) => thesisFacts(thesis).length > 0;

export function ThesisDetail({ thesis }: { thesis: Thesis }) {
  return (
    <div className={`wrap ${styles.detail}`}>
      <dl className={`${styles.about} ${styles.thesisFacts}`}>
        {thesisFacts(thesis).map((fact) => (
          <div key={fact.term}>
            <dt>{fact.term}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
