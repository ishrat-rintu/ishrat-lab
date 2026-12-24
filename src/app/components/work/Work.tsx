import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import LayerKey from "@/app/components/ui/LayerKey";
import SectionHeading from "@/app/components/ui/SectionHeading";
import { COPY } from "@/content/copy";
import { layersFor } from "@/content/layers";
import { GITHUB_URL } from "@/content/site";
import { CATEGORIES, featured } from "@/content/work";
import { projects, thesis } from "@/data";
import type { Project } from "@/types";
import Explorer, { type ExplorerProject } from "./Explorer";
import ProjectDetail, { hasThesisDetail, ThesisDetail } from "./ProjectDetail";
import EchoSphere from "./rooms/EchoSphere";
import ExploreEase from "./rooms/ExploreEase";
import Farrior from "./rooms/Farrior";
import Ocmp from "./rooms/Ocmp";
import Prepcart from "./rooms/Prepcart";
import Restaurant from "./rooms/Restaurant";
import styles from "./work.module.css";

/** Full layouts, by slug. Every other project uses ProjectDetail. */
const ROOMS: Record<string, ReactNode> = {
  ocmp: <Ocmp />,
  "farrior-homes": <Farrior />,
  prepcart: <Prepcart />,
  restaurant: <Restaurant />,
  "explore-ease": <ExploreEase />,
  echosphere: <EchoSphere />,
};

/** Featured projects come first in their group, in their featured order. */
const rank = (project: Project) => {
  const index = featured.findIndex((entry) => entry.slug === project.slug);
  return index === -1 ? featured.length : index;
};

const row = (project: Project): ExplorerProject => {
  const layers = layersFor(project.technologies);
  return {
    slug: project.slug,
    title: project.title,
    line: project.line,
    layers,
    layerKey: <LayerKey used={layers} caption="hidden" />,
    panel: ROOMS[project.slug] ?? <ProjectDetail project={project} />,
  };
};

const thesisRow: ExplorerProject = {
  slug: thesis.slug,
  title: thesis.title,
  short: "Undergraduate thesis",
  line: thesis.context,
  layers: [],
  layerKey: null,
  panel: hasThesisDetail(thesis) ? <ThesisDetail thesis={thesis} /> : null,
};

export default function Work() {
  const categories = CATEGORIES.map(({ key, ...category }) => ({
    ...category,
    projects: [
      ...(key === "research" ? [thesisRow] : []),
      ...projects
        .filter((project) => project.category === key)
        .sort((a, b) => rank(a) - rank(b))
        .map(row),
    ],
  }));

  return (
    <section id="work" aria-labelledby="work-title" className={styles.work}>
      <div className="wrap">
        <SectionHeading id="work-title" title={COPY.sections.work.heading}>
          <p>{COPY.sections.work.text}</p>
        </SectionHeading>
      </div>

      <Explorer categories={categories} />

      <p className={`wrap ${styles.elsewhere}`}>
        <a className="link" href={GITHUB_URL} target="_blank" rel="noreferrer">
          More on GitHub <span className="sr-only">(opens in a new tab)</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </p>
    </section>
  );
}
