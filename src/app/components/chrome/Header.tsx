"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CONTACT_EMAIL, GITHUB_URL, LINKEDIN_URL, NAV_ITEMS } from "@/content/site";
import { personalInfo } from "@/data";
import styles from "./chrome.module.css";
import ThemeButton from "./ThemeButton";

/** Sections observed for the active link; sub-sections report their parent. */
const SECTIONS: Record<string, string> = {
  about: "about",
  work: "work",
  expertise: "expertise",
  systems: "systems",
  record: "record",
  playground: "playground",
  contact: "contact",
};

export default function Header() {
  const [solid, setSolid] = useState(false);
  const [named, setNamed] = useState(false);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const list = useRef<HTMLUListElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDialogElement>(null);

  // Over the hero only the links show. The name arrives when the hero's own
  // title block has left, and the bar turns solid once the stage lets go.
  useEffect(() => {
    const update = () => {
      const hero = document.getElementById("top");
      const stage = hero?.querySelector<HTMLElement>('[data-hero="stage"]');
      const pinned = stage && getComputedStyle(stage).position === "sticky";
      const room = hero && stage && pinned ? hero.offsetHeight - stage.offsetHeight : 0;
      setSolid(!hero || window.scrollY > (room ? room - window.innerHeight * 0.4 : 24));
      setNamed(!hero || window.scrollY > (room ? room * 0.17 : window.innerHeight * 0.6));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const name = SECTIONS[entry.target.id];
          if (entry.isIntersecting) setActive(name);
          else setActive((current) => (current === name ? "" : current));
        }
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    Object.keys(SECTIONS).forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [pathname]);

  // One underline that slides to the active link.
  useLayoutEffect(() => {
    const move = () => {
      const bar = indicator.current;
      if (!bar) return;
      const link = list.current?.querySelector<HTMLElement>('a[aria-current="location"]');
      bar.style.opacity = link ? "1" : "0";
      if (link) {
        bar.style.width = `${link.offsetWidth}px`;
        bar.style.translate = `${link.offsetLeft}px 0`;
      }
    };
    move();
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [active]);

  const close = () => menu.current?.close();

  return (
    <header className={styles.header} data-solid={solid} data-named={named}>
      <div className={`wrap ${styles.bar}`}>
        <Link className={styles.brand} href="/#top">
          <span>{personalInfo.name}</span>
          <span>{personalInfo.title}</span>
        </Link>

        <nav className={styles.nav} aria-label="Primary">
          <ul ref={list}>
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={`/#${item.id}`}
                  aria-current={active === item.id ? "location" : undefined}
                  data-magnetic={item.id === "contact" ? "" : undefined}
                  className={item.id === "contact" ? styles.contactLink : undefined}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <span ref={indicator} className={styles.indicator} aria-hidden="true" />
        </nav>

        <div className={styles.tools}>
          <ThemeButton />
          <button
            type="button"
            className={styles.menuButton}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => {
              menu.current?.showModal();
              setOpen(true);
            }}
          >
            Menu
          </button>
        </div>
      </div>

      <dialog ref={menu} className={styles.sheet} aria-label="Menu" onClose={() => setOpen(false)}>
        <div className={styles.sheetBar}>
          <p>
            {personalInfo.name}
            <span>{personalInfo.title}</span>
          </p>
          <button type="button" className={styles.menuButton} onClick={close}>
            Close
          </button>
        </div>
        <nav aria-label="Menu">
          <ul>
            {NAV_ITEMS.map((item, index) => (
              <li key={item.id} style={{ "--order": index } as React.CSSProperties}>
                <a href={`/#${item.id}`} onClick={close}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className={styles.sheetFoot}>
          <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
            Email
          </a>
          <a className="link" href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a className="link" href={LINKEDIN_URL} target="_blank" rel="noreferrer">
            LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </dialog>
    </header>
  );
}
