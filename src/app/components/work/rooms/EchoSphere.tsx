import Image from "next/image";
import { getFeatured } from "@/content/work";
import feed from "@/assets/work/echosphere-feed.webp";
import phone from "@/assets/work/echosphere-mobile.webp";
import RoomHeader, { RoomNotes } from "../RoomHeader";
import room from "../room.module.css";
import styles from "./echosphere.module.css";

// The category list on the live site.
const CATEGORIES = [
  "All News",
  "Breaking News",
  "Business",
  "Technology",
  "Health",
  "Sports",
  "Entertainment",
  "Science",
  "Politics",
  "Education",
  "Lifestyle",
];

export default function EchoSphere() {
  const entry = getFeatured("echosphere");

  return (
    <article id={entry.slug} className={room.room} aria-labelledby={`${entry.slug}-title`}>
      <div className="wrap">
        <div className={styles.columns}>
          <div className={styles.side}>
            <RoomHeader entry={entry} stacked />
            <div>
              <h4 className={styles.subheading}>Categories</h4>
              <ul className={styles.categories}>
                {CATEGORIES.map((category) => (
                  <li key={category}>{category}</li>
                ))}
              </ul>
            </div>
          </div>

          <figure className={styles.feed} data-parallax="-3">
            <Image
              src={feed}
              alt="The news feed: headlines with author, date, photograph, summary and rating"
              sizes="(min-width: 64rem) 42rem, 92vw"
              placeholder="blur"
            />
          </figure>
          <figure className={styles.phone} data-parallax="-8">
            <Image
              src={phone}
              alt="The same feed on a phone"
              sizes="(min-width: 64rem) 20rem, 60vw"
              placeholder="blur"
            />
          </figure>
        </div>

        <RoomNotes entry={entry} />
      </div>
    </article>
  );
}
