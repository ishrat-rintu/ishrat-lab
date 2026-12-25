"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/useMediaQuery";
import { MIN_HEIGHT_3D, canRender3D } from "@/lib/webgl";
import { WORLD_STATE, type WorldState } from "../world/events";
import { layerAt, riseAt, smooth } from "../world/geometry";
import styles from "./hero.module.css";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Keeps the hero's HTML in step with the walk: the title block leaves, the rail
 * marks the layer being passed, and the sheet that becomes About comes forward.
 * The 3D space itself is drawn by world/World.tsx.
 */
export default function HeroStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const section = ref.current;
    if (!section || reduced) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const part = (name: string) => section.querySelector<HTMLElement>(`[data-hero="${name}"]`);
    const stage = part("stage");
    const frame = part("frame");
    const sheet = part("sheet");
    const cutter = part("cutter");
    if (!stage || !frame || !sheet || !cutter) return;

    // Short screens cannot hold a pinned stage, and some browsers cannot draw it.
    const unpin = () => {
      section.dataset.static = "";
    };
    if (window.innerHeight < MIN_HEIGHT_3D || !canRender3D()) {
      unpin();
      return () => {
        delete section.dataset.static;
      };
    }

    const layers = [...section.querySelectorAll<HTMLElement>('[data-hero="layer"]')];
    const exits = [...section.querySelectorAll<HTMLElement>('[data-hero="exit"]')];
    let progress = 0;
    let revealed = false;

    const read = () => {
      const room = section.offsetHeight - stage.offsetHeight;
      return room > 0 ? clamp(-section.getBoundingClientRect().top / room) : 0;
    };

    const onScroll = () => {
      progress = read();
      const leave = smooth(0.02, 0.15, progress);
      for (const element of exits) {
        element.style.opacity = String(1 - leave);
        element.style.translate = `0 ${-56 * leave}px`;
        element.style.visibility = leave > 0.995 ? "hidden" : "";
      }
      const current = layerAt(progress);
      layers.forEach((layer, i) => {
        layer.dataset.active = String(i === current);
      });
      section.style.setProperty("--rail", String(smooth(0.13, 0.2, progress) * (1 - smooth(0.78, 0.84, progress))));
      // The last sheet comes forward and becomes the ground of the next section.
      const rise = riseAt(progress);
      sheet.style.visibility = rise > 0 ? "visible" : "hidden";
      sheet.style.clipPath = `inset(${(1 - rise) * 50}% ${(1 - rise) * 50}%)`;
      section.style.setProperty("--fade", String(1 - smooth(0.9, 0.975, progress)));
    };

    /** A cutter line crosses the screen and leaves the space behind it. */
    const reveal = () => {
      revealed = true;
      const world = document.querySelector<HTMLElement>("[data-world]");
      if (!world || progress > 0.03) return;
      const drawing = frame.querySelector("svg");
      const width = stage.clientWidth;
      const left = frame.getBoundingClientRect().left - stage.getBoundingClientRect().left;
      const timing: KeyframeAnimationOptions = { duration: 1200, easing: "cubic-bezier(0.65, 0, 0.35, 1)" };
      world.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], timing);
      drawing?.animate(
        [
          { opacity: 1, clipPath: `inset(-20% -40% -20% ${-left}px)` },
          { opacity: 1, clipPath: `inset(-20% -40% -20% ${width - left}px)` },
        ],
        timing,
      );
      cutter.animate(
        [
          { opacity: 1, translate: "0 0" },
          { opacity: 1, translate: `${width}px 0` },
        ],
        timing,
      );
    };

    const onWorld = (event: Event) => {
      const state = (event as CustomEvent<WorldState>).detail;
      // It never started: let go of the pin and show the drawing instead.
      if (state === "failed") unpin();
      else {
        section.dataset.state = state;
        if (state === "live" && !revealed) reveal();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(WORLD_STATE, onWorld);
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(WORLD_STATE, onWorld);
      delete section.dataset.state;
      delete section.dataset.static;
      section.style.removeProperty("--fade");
      section.style.removeProperty("--rail");
      for (const element of exits) element.removeAttribute("style");
      sheet.removeAttribute("style");
    };
  }, [reduced]);

  return (
    <section id="top" ref={ref} className={`surface-graphite ${styles.hero}`} aria-labelledby="hero-title">
      {children}
    </section>
  );
}
