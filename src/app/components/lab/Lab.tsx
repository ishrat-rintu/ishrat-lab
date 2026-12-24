import Experiments from "@/app/components/playground/Experiments";
import SectionHeading from "@/app/components/ui/SectionHeading";
import { COPY } from "@/content/copy";
import styles from "./lab.module.css";

/** The playground: the particle field, the pin field and whatever comes next. */
export default function Lab() {
  return (
    <section id="playground" className={`section ${styles.lab}`} aria-labelledby="playground-title">
      <div className="wrap">
        <SectionHeading id="playground-title" title={COPY.sections.playground.heading}>
          <p>{COPY.sections.playground.text}</p>
        </SectionHeading>
        <Experiments />
      </div>
    </section>
  );
}
