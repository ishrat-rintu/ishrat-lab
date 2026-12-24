import SectionHeading from "@/app/components/ui/SectionHeading";
import { COPY } from "@/content/copy";
import Field from "./Field";
import styles from "./lab.module.css";

export default function Lab() {
  return (
    <section id="lab" className={`section ${styles.lab}`} aria-labelledby="lab-title">
      <div className="wrap">
        <SectionHeading id="lab-title" title={COPY.sections.lab.heading}>
          <p>{COPY.sections.lab.text}</p>
        </SectionHeading>
        <Field />
      </div>
    </section>
  );
}
