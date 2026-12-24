import type { ReactNode } from "react";
import styles from "./ui.module.css";

interface SectionHeadingProps {
  id: string;
  title: string;
  children?: ReactNode;
}

/** Heading in columns 1-6, supporting text in 8-12; stacked on small screens. */
export default function SectionHeading({ id, title, children }: SectionHeadingProps) {
  return (
    <header className={styles.heading}>
      <h2 id={id} className="heading-section" data-reveal="lines">
        {title}
      </h2>
      {children ? <div className={styles.headingText}>{children}</div> : null}
    </header>
  );
}
