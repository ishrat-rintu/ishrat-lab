import { Plus } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import SectionHeading from "@/app/components/ui/SectionHeading";
import { COPY } from "@/content/copy";
import {
  achievements,
  certifications,
  education,
  experiences,
  leadershipActivities,
  ongoingCourses,
} from "@/data";
import styles from "./record.module.css";

const FROM = 2016;
const TO = 2027;
const TICKS = [2016, 2018, 2020, 2022, 2024, 2026];

const position = (year: number) => ((year - FROM) / (TO - FROM)) * 100;

interface Entry {
  kind: "work" | "study" | "service" | "current";
  title: string;
  place: string;
  period: string;
  /** Where the bar starts and ends on the axis. */
  span: [number, number];
  detail: ReactNode;
}

const [degree, higher, secondary] = education;
const [job] = experiences;
const [university, scouts] = leadershipActivities;
const [course] = ongoingCourses;

/** "BRAC University, Dhaka": the city is enough here. */
const placed = (entry: (typeof education)[number]) => `${entry.institution}, ${entry.location.split(",")[0]}`;

// Newest first. Spans follow the printed periods; a course with no start date
// is drawn as open-ended at the present.
const ENTRIES: Entry[] = [
  {
    kind: "current",
    title: course.title,
    place: course.provider,
    period: course.status,
    span: [2026.5, 2027],
    detail: <p>A course I am taking now.</p>,
  },
  {
    kind: "work",
    title: job.role,
    place: job.company,
    period: job.period,
    span: [2025.92, 2026.5],
    detail: (
      <ul>
        {job.description.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    ),
  },
  {
    kind: "study",
    title: degree.degree,
    place: placed(degree),
    period: degree.period,
    span: [2021, 2025],
    detail: (
      <>
        {degree.cgpa ? <p>CGPA {degree.cgpa}</p> : null}
        {degree.thesis ? <p>Thesis: {degree.thesis}.</p> : null}
        {degree.coursework ? <p>Coursework: {degree.coursework.join(", ")}.</p> : null}
      </>
    ),
  },
  {
    kind: "service",
    title: university.role,
    place: university.organization,
    period: university.period,
    span: [2021, 2025],
    detail: <p>{university.description}</p>,
  },
  {
    kind: "study",
    title: higher.degree,
    place: placed(higher),
    period: higher.period,
    span: [2018, 2020],
    detail: <p>{higher.result}</p>,
  },
  {
    kind: "service",
    title: scouts.role,
    place: scouts.organization,
    period: scouts.period,
    span: [2017, 2020],
    detail: <p>{scouts.description}</p>,
  },
  {
    kind: "study",
    title: secondary.degree,
    place: placed(secondary),
    period: secondary.period,
    span: [2016, 2018],
    detail: <p>{secondary.result}</p>,
  },
];

const KINDS = [
  { id: "work", name: "Work" },
  { id: "study", name: "Study" },
  { id: "service", name: "Service" },
  { id: "current", name: "In progress" },
];

export default function Journey() {
  const [award, ...others] = achievements;
  // The award appears in both lists in data.ts; show it once.
  const certificates = certifications.filter((item) => !item.title.startsWith("NDAC"));

  return (
    <section id="record" className={`section ${styles.record}`} aria-labelledby="journey-title">
      <div className="wrap">
        <SectionHeading id="journey-title" title={COPY.sections.journey.heading}>
          <p>{COPY.sections.journey.text}</p>
        </SectionHeading>

        <ul className={styles.legend} aria-label="Key">
          {KINDS.map((kind) => (
            <li key={kind.id} data-kind={kind.id}>
              <span aria-hidden="true" />
              {kind.name}
            </li>
          ))}
        </ul>

        <div className={styles.axis} aria-hidden="true">
          <div>
            {TICKS.map((year) => (
              <span key={year} style={{ left: `${position(year)}%` }}>
                {year}
              </span>
            ))}
          </div>
        </div>

        <div className={styles.rows} data-quiet>
          {ENTRIES.map((entry) => (
            <details key={entry.title} className={styles.row} data-kind={entry.kind}>
              <summary>
                <span className={styles.what}>
                  <span className={styles.title}>{entry.title}</span>
                  <span className={styles.place}>{entry.place}</span>
                  <span className="note">{entry.period}</span>
                </span>
                <span className={styles.track} aria-hidden="true">
                  <span
                    className={styles.bar}
                    data-reveal="rule"
                    style={
                      {
                        left: `${position(entry.span[0])}%`,
                        width: `${position(entry.span[1]) - position(entry.span[0])}%`,
                      } as CSSProperties
                    }
                  />
                </span>
                <Plus size={18} aria-hidden="true" />
              </summary>
              <div className={styles.detail}>{entry.detail}</div>
            </details>
          ))}
        </div>

        <div className={styles.recognition}>
          <SectionHeading id="recognition-title" title={COPY.sections.recognition.heading}>
            <p>{COPY.sections.recognition.text}</p>
          </SectionHeading>

          <div className={styles.award}>
            <h3 data-reveal="lines">{award.title}</h3>
            <p>{award.description}</p>
          </div>

          <ul className={styles.honours}>
            {others.map((item) => (
              <li key={item.title} data-reveal="rise">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </li>
            ))}
            {certificates.map((item) => (
              <li key={item.title} data-reveal="rise">
                <h3>{item.title}</h3>
                <p>
                  {item.issuer}, {item.year}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
