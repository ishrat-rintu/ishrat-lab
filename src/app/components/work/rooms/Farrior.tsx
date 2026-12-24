import Image from "next/image";
import type { CSSProperties } from "react";
import { getFeatured } from "@/content/work";
import home from "@/assets/work/farrior-home.webp";
import RoomHeader, { RoomNotes } from "../RoomHeader";
import room from "../room.module.css";
import styles from "./farrior.module.css";

const LANES = [
  { name: "Chat between users", tool: "Socket.IO" },
  { name: "Background workflows", tool: "RabbitMQ" },
  { name: "Payments", tool: "Stripe" },
  { name: "Feature access", tool: "Subscription" },
];

export default function Farrior() {
  const entry = getFeatured("farrior-homes");

  return (
    <article id={entry.slug} className={room.room} aria-labelledby={`${entry.slug}-title`}>
      <div className="wrap">
        <RoomHeader entry={entry} />

        <figure>
          <div className={styles.frame} data-reveal="mask">
            <div className={styles.drift} data-parallax="6">
              <Image
                src={home}
                alt="Farrior Homes home page: “Your Trusted Real Estate Partner in the South Suburbs” over a photograph of a house"
                sizes="(min-width: 90rem) 84rem, 94vw"
                placeholder="blur"
              />
            </div>
          </div>
          <figcaption className={`note ${styles.caption}`}>
            Web archive snapshot, April 2026. The live site is not reachable.
          </figcaption>
        </figure>

        <ul className={styles.lanes} data-scrub aria-label="What runs behind the pages">
          {LANES.map((lane, index) => (
            <li key={lane.tool} style={{ "--i": index } as CSSProperties}>
              <span className={styles.lane}>{lane.name}</span>
              <span className={styles.track} aria-hidden="true">
                <span />
              </span>
              <span className={styles.tool}>{lane.tool}</span>
            </li>
          ))}
        </ul>

        <RoomNotes entry={entry} />
      </div>
    </article>
  );
}
