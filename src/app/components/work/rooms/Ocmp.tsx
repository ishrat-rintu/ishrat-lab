import Image from "next/image";
import type { CSSProperties } from "react";
import { getFeatured } from "@/content/work";
import home from "@/assets/work/ocmp-home.webp";
import phone from "@/assets/work/ocmp-mobile.webp";
import RoomHeader, { RoomNotes } from "../RoomHeader";
import room from "../room.module.css";
import styles from "./ocmp.module.css";

// The linked records named in data.ts. No relationships between them are drawn.
const RECORDS = [
  "Drivers",
  "Vehicles",
  "Maintenance",
  "Repairs",
  "Tools",
  "Certifications",
  "Operations",
];
const ROLES = ["Super admin", "Transport manager", "Standalone user"];

export default function Ocmp() {
  const entry = getFeatured("ocmp");

  return (
    <article id={entry.slug} className={room.room} aria-labelledby={`${entry.slug}-title`}>
      <div className="wrap">
        <RoomHeader entry={entry} titleClassName={styles.title} />

        <figure className={styles.shots}>
          <div className={styles.desktop} data-reveal="mask">
            <Image
              data-reveal-inner
              src={home}
              alt="OCMP home page, headed “Compliance under control. Your operation, in one place.”"
              sizes="(min-width: 64rem) 72vw, 100vw"
              placeholder="blur"
            />
          </div>
          <div className={styles.phone} data-parallax="-6">
            <Image
              src={phone}
              alt="The same page on a phone"
              sizes="(min-width: 64rem) 18vw, 34vw"
              placeholder="blur"
            />
          </div>
          <figcaption className="note">ocmp.co.uk public pages, captured 25 December 2026</figcaption>
        </figure>

        <div className={styles.records} data-scrub>
          <h4 className={styles.subheading}>Records I worked with, from drivers to operations</h4>
          <ol className={styles.spine}>
            {RECORDS.map((record, index) => (
              <li key={record} style={{ "--i": index } as CSSProperties}>
                {record}
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.roles}>
          <h4 className={styles.subheading}>Three roles, each with its own permissions</h4>
          <ul>
            {ROLES.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
          <p className="note">Access follows a role-based subscription with a 7-day free trial.</p>
        </div>

        <RoomNotes entry={entry} />
      </div>
    </article>
  );
}
