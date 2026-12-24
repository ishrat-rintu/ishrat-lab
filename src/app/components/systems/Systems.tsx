import SectionHeading from "@/app/components/ui/SectionHeading";
import { COPY } from "@/content/copy";
import Diagram from "./Diagram";
import styles from "./systems.module.css";

export default function Systems() {
  return (
    <section id="systems" className={`section ${styles.section}`} aria-labelledby="systems-title">
      <div className="wrap">
        <SectionHeading id="systems-title" title={COPY.sections.systems.heading}>
          <p>{COPY.sections.systems.text}</p>
        </SectionHeading>
        <Diagram />
      </div>
    </section>
  );
}
