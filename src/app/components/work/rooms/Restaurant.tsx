import Image from "next/image";
import { getFeatured } from "@/content/work";
import cards from "@/assets/work/restaurant-cards.webp";
import tabs from "@/assets/work/restaurant-tabs.webp";
import RoomHeader, { RoomNotes } from "../RoomHeader";
import room from "../room.module.css";
import styles from "./restaurant.module.css";

// Both lists restate the project's highlights and build notes.
const CUSTOMER = ["Browse the menu by category", "Keep a cart", "Pay by card through Stripe", "Leave reviews"];
const ADMIN = [
  "Add and edit dishes",
  "Mark each order pending, completed or cancelled",
  "Manage users",
  "Check sales charts",
];

export default function Restaurant() {
  const entry = getFeatured("restaurant");

  return (
    <article id={entry.slug} className={room.room} aria-labelledby={`${entry.slug}-title`}>
      <div className="wrap">
        <RoomHeader entry={entry} titleClassName={styles.title} />

        <div className={styles.split}>
          <div className={styles.customer}>
            <h4>Customer</h4>
            <figure data-reveal="mask">
              <Image className={styles.tabs} src={tabs} alt="Menu category tabs: salad, pizza, soup, desserts, drinks" sizes="(min-width: 64rem) 35rem, 92vw" />
              <div className={styles.cards}>
                <Image data-reveal-inner src={cards} alt="Photographs of a salad and a pizza" sizes="(min-width: 64rem) 35rem, 92vw" placeholder="blur" />
              </div>
              <figcaption className="note">Details from the live site</figcaption>
            </figure>
            <ul>
              {CUSTOMER.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className={styles.admin}>
            <h4>Admin</h4>
            <ul>
              {ADMIN.map((item) => (
                <li key={item} data-reveal="rise">
                  {item}
                </li>
              ))}
            </ul>
            <p className="note">The admin screens are behind sign-in, so none are shown.</p>
          </div>
        </div>

        <RoomNotes entry={entry} />
      </div>
    </article>
  );
}
