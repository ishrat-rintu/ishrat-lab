import Image from "next/image";
import { COPY } from "@/content/copy";
import { education, languages, ongoingCourses, personalInfo } from "@/data";
import styles from "./about.module.css";

const spoken = (level: string) =>
  languages
    .filter((language) => language.level === level)
    .map((language) => language.name)
    .join(" and ");

export default function About() {
  const degree = education[0];
  const course = ongoingCourses[0];
  const facts = [
    { term: "Based in", value: personalInfo.location },
    { term: "Degree", value: `${degree.degree}, ${degree.institution}, ${degree.period}` },
    { term: "Studying now", value: `${course.title} at ${course.provider}` },
    { term: "Languages", value: `${spoken("Fluent")} (fluent), ${spoken("Intermediate")} (intermediate)` },
  ];

  return (
    <section id="about" className={`surface-sheet ${styles.about}`} aria-labelledby="about-title">
      <div className="wrap">
        <h2 id="about-title" className="sr-only">
          About
        </h2>
        <p className={styles.statement} data-reveal="lines">
          {COPY.about.statement}
        </p>

        <div className={styles.columns}>
          <div className={styles.portrait} data-reveal="mask">
            <div className={styles.photo} data-reveal-inner>
              <Image
                src="/ishrat.png"
                alt={personalInfo.name}
                width={682}
                height={712}
                // Cropped to 4:5, so it needs about 1.2 times the box's width.
                sizes="(min-width: 26.25rem) 28.5rem, calc(120vw - 3rem)"
              />
            </div>
          </div>

          <div className={styles.text}>
            {COPY.about.paragraphs.map((paragraph) => (
              <p key={paragraph} data-reveal="rise">
                {paragraph}
              </p>
            ))}
            <dl className={styles.facts} data-reveal="rise">
              {facts.map((fact) => (
                <div key={fact.term}>
                  <dt>{fact.term}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <ul className={styles.principles}>
          {COPY.about.principles.map((principle) => (
            <li key={principle.title} data-reveal="rise">
              <h3>{principle.title}</h3>
              <p>{principle.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
