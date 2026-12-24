import LayerKey from "@/app/components/ui/LayerKey";
import ProjectLinks from "@/app/components/ui/ProjectLinks";
import SectionHeading from "@/app/components/ui/SectionHeading";
import { COPY } from "@/content/copy";
import { layersFor } from "@/content/layers";
import { featured, moreProjects } from "@/content/work";
import MoreWork from "./MoreWork";
import EchoSphere from "./rooms/EchoSphere";
import ExploreEase from "./rooms/ExploreEase";
import Farrior from "./rooms/Farrior";
import Ocmp from "./rooms/Ocmp";
import Prepcart from "./rooms/Prepcart";
import Restaurant from "./rooms/Restaurant";
import styles from "./work.module.css";

export default function Work() {
  // The filterable list is a client component, so it gets the rows already built.
  const rows = moreProjects.map((project) => {
    const layers = layersFor(project.technologies);
    return {
      title: project.title,
      description: project.description,
      stack: project.technologies.join(", "),
      builtAt: project.builtAt,
      layers,
      key: <LayerKey used={layers} caption="hidden" />,
      links: (
        <ProjectLinks
          project={project}
          liveLabel={project.liveLink?.includes("youtu") ? "Watch demo video" : "Live"}
          sourceLabel="Source"
        />
      ),
    };
  });

  return (
    <section id="work" aria-labelledby="work-title">
      <div className={`wrap ${styles.intro}`}>
        <SectionHeading id="work-title" title={COPY.sections.work.heading}>
          <p>{COPY.sections.work.text}</p>
        </SectionHeading>

        <ol className={styles.index} aria-label="Featured projects">
          {featured.map((entry) => (
            <li key={entry.slug} data-reveal="rise">
              <a href={`#${entry.slug}`}>
                <span className={styles.name}>{entry.title}</span>
                <span className={styles.line}>{entry.line}</span>
                <LayerKey used={entry.layers} caption="hidden" />
              </a>
            </li>
          ))}
        </ol>
      </div>

      <Ocmp />
      <Farrior />
      <Prepcart />
      <Restaurant />
      <ExploreEase />
      <EchoSphere />

      <MoreWork heading={COPY.sections.more.heading} text={COPY.sections.more.text} rows={rows} />
    </section>
  );
}
