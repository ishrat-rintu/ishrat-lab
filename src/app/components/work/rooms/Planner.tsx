"use client";

import Image from "next/image";
import { useState } from "react";
import planner from "@/assets/work/explore-planner.webp";
import styles from "./planner.module.css";

// Where each field sits on the screenshot, as percentages of the picture.
const FIELDS = [
  { word: "City", about: "The city you are in now.", top: 23.7, height: 8.9, width: 92.4 },
  { word: "Place", about: "The kind of place: hill, lake or historical.", top: 42.4, height: 5.6, width: 49 },
  { word: "Budget", about: "What you can spend, in US dollars.", top: 57.7, height: 8.9, width: 92.4 },
  { word: "Days", about: "How many days you want to stay.", top: 74.7, height: 8.9, width: 92.4 },
];

/** The four questions of the planner, pointed out on its real form. */
export default function Planner() {
  const [chosen, setChosen] = useState(0);
  const field = FIELDS[chosen];

  return (
    <div className={styles.planner}>
      <div className={styles.questions}>
        <p className={styles.intro}>The planner asks for four things.</p>
        <ul>
          {FIELDS.map((item, index) => (
            <li key={item.word}>
              <button
                type="button"
                aria-pressed={chosen === index}
                onClick={() => setChosen(index)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setChosen(index);
                }}
                onFocus={() => setChosen(index)}
              >
                {item.word}.
              </button>
            </li>
          ))}
        </ul>
        <p className={styles.about} aria-live="polite">
          {field.about}
        </p>
      </div>

      <figure className={styles.form}>
        <div className={styles.shot}>
          <Image
            src={planner}
            alt="The Explore Ease planner form, with fields for city, type of place, budget and number of days"
            sizes="(min-width: 64rem) 33rem, 92vw"
            placeholder="blur"
          />
          <span
            className={styles.outline}
            style={{ top: `${field.top}%`, height: `${field.height}%`, width: `${field.width}%` }}
            aria-hidden="true"
          />
        </div>
        <figcaption className="note">The planner on the live site</figcaption>
      </figure>
    </div>
  );
}
