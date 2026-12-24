"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MoonStar, SunMedium } from "lucide-react";
import styles from "./chrome.module.css";

type Theme = "light" | "dark";

const current = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function saved(): Theme | null {
  try {
    const value = localStorage.getItem("theme");
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null; // Switching still works without storage.
  }
}

const show = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
};

/** Light and dark, following the system until the visitor chooses. */
export default function ThemeButton() {
  const theme = useSyncExternalStore(subscribe, current, () => "dark" as Theme);

  useEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: light)");
    const follow = () => show(saved() ?? (system.matches ? "light" : "dark"));
    system.addEventListener("change", follow);
    window.addEventListener("storage", follow);
    return () => {
      system.removeEventListener("change", follow);
      window.removeEventListener("storage", follow);
    };
  }, []);

  const toggle = () => {
    const next: Theme = current() === "light" ? "dark" : "light";
    show(next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // The choice still holds for this page.
    }
  };

  return (
    <button
      type="button"
      className={styles.themeButton}
      onClick={toggle}
      aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
    >
      {theme === "light" ? <MoonStar size={18} aria-hidden="true" /> : <SunMedium size={18} aria-hidden="true" />}
    </button>
  );
}
