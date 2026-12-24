import { getFeatured } from "@/content/work";
import RoomHeader, { RoomNotes } from "../RoomHeader";
import room from "../room.module.css";
import Planner from "./Planner";

export default function ExploreEase() {
  const entry = getFeatured("explore-ease");

  return (
    <article id={entry.slug} className={room.room} aria-labelledby={`${entry.slug}-title`}>
      <div className="wrap">
        <RoomHeader entry={entry} liveLabel="Open the planner" />
        <Planner />
        <RoomNotes entry={entry} />
      </div>
    </article>
  );
}
