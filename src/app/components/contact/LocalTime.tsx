"use client";

import { useSyncExternalStore } from "react";
import { TIME_ZONE } from "@/content/site";

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(timer);
};

/** The time where I am. The server leaves it blank so the page can stay static. */
export default function LocalTime() {
  const time = useSyncExternalStore(
    subscribe,
    () => clock.format(new Date()),
    () => "",
  );

  return time ? <time dateTime={time}>{time}</time> : <span aria-hidden="true">--:--</span>;
}
