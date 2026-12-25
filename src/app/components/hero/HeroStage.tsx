"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/useMediaQuery";
import { hasWebGL, whenIdle } from "@/lib/webgl";
import styles from "./hero.module.css";
import type { Anchor, HeroScene } from "./scene";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const win = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** WebGL2 on real graphics hardware, and no request to save data. */
function canRender3D() {
  // ?force3d skips the hardware check, for testing on software renderers.
  if (new URLSearchParams(window.location.search).has("force3d")) return hasWebGL();
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return false;
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(context);
}

/**
 * Drives the server-rendered hero: turns scroll position into progress, loads the
 * 3D scene once the page is idle and keeps the HTML in step with it.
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
    const host = part("canvas");
    const sheet = part("sheet");
    const cutter = part("cutter");
    if (!stage || !frame || !host || !sheet || !cutter) return;

    // Short screens cannot hold a pinned stage, and some browsers cannot draw it.
    if (window.innerHeight < 576 || !canRender3D()) {
      section.dataset.static = "";
      return () => {
        delete section.dataset.static;
      };
    }

    const labels = [...section.querySelectorAll<HTMLElement>('[data-hero="label"]')];
    const exits = [...section.querySelectorAll<HTMLElement>('[data-hero="exit"]')];
    let scene: HeroScene | null = null;
    let cancelled = false;
    let progress = 0;

    const read = () => {
      const room = section.offsetHeight - stage.offsetHeight;
      return room > 0 ? clamp(-section.getBoundingClientRect().top / room) : 0;
    };

    const applyDom = (p: number) => {
      const leave = win(p, 0.02, 0.17);
      for (const element of exits) {
        element.style.opacity = String(1 - leave);
        element.style.translate = `0 ${-56 * leave}px`;
        element.style.visibility = leave > 0.995 ? "hidden" : "";
      }
      // The last sheet comes forward and becomes the ground of the next section.
      const rise = win(p, 0.83, 0.965);
      sheet.style.visibility = rise > 0 ? "visible" : "hidden";
      sheet.style.clipPath = `inset(${(1 - rise) * 50}% ${(1 - rise) * 50}%)`;
      section.style.setProperty("--fade", String(1 - win(p, 0.9, 0.975)));
    };

    const onFrame = (anchors: Anchor[], p: number) => {
      const width = stage.clientWidth;
      labels.forEach((label, i) => {
        const shown = win(p, 0.34 + 0.04 * i, 0.44 + 0.04 * i) * (1 - win(p, 0.81, 0.85));
        label.style.opacity = String(shown);
        label.style.setProperty("--x", `${Math.min(width - 104, Math.max(104, anchors[i].x))}px`);
        label.style.setProperty("--y", `${anchors[i].y}px`);
        label.style.setProperty("--lead", `${anchors[i].lead}px`);
        label.dataset.active = String(Math.abs(p - (0.56 + 0.055 * i)) < 0.028);
      });
    };

    const measure = () => {
      if (!scene) return;
      const stageBox = stage.getBoundingClientRect();
      const frameBox = frame.getBoundingClientRect();
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const portrait = width / height < 0.9;
      // Room above and below the exploded stack for the two rows of labels.
      const band = Math.max(height * 0.2, 148);
      scene.setFrames({
        width,
        height,
        dpr: window.devicePixelRatio || 1,
        rest: {
          x: frameBox.left - stageBox.left,
          y: frameBox.top - stageBox.top,
          w: frameBox.width,
          h: frameBox.height,
        },
        exploded: portrait
          ? { x: width * 0.06, y: 76, w: width * 0.88, h: height * 0.6 - 76 }
          : { x: width * 0.06, y: band, w: width * 0.88, h: height - band * 2 },
      });
    };

    const onScroll = () => {
      progress = read();
      applyDom(progress);
      scene?.setProgress(progress);
    };

    const onPointer = (event: PointerEvent) => {
      if (progress > 0.86) return;
      scene?.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    };
    const onLeave = () => scene?.setPointer(0, 0);

    /** A cutter line crosses the drawing and leaves the machined part behind it. */
    const reveal = () => {
      section.dataset.state = "live";
      if (progress > 0.03) return;
      const drawing = frame.querySelector("svg");
      const stageBox = stage.getBoundingClientRect();
      const frameBox = frame.getBoundingClientRect();
      const from = frameBox.left - stageBox.left - 48;
      const to = frameBox.right - stageBox.left + 48;
      const timing: KeyframeAnimationOptions = {
        duration: 1100,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
      };
      host.animate(
        [
          { clipPath: `inset(0 ${stageBox.width - from}px 0 0)` },
          { clipPath: `inset(0 ${stageBox.width - to}px 0 0)` },
        ],
        timing,
      );
      drawing?.animate(
        [
          { opacity: 1, clipPath: `inset(-20% -20% -20% ${from - (frameBox.left - stageBox.left)}px)` },
          { opacity: 1, clipPath: `inset(-20% -20% -20% ${to - (frameBox.left - stageBox.left)}px)` },
        ],
        timing,
      );
      cutter.animate(
        [
          { opacity: 1, translate: `${from}px 0` },
          { opacity: 1, translate: `${to}px 0` },
        ],
        timing,
      );
    };

    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    resize.observe(frame);
    const inView = new IntersectionObserver(([entry]) => scene?.setVisible(entry.isIntersecting));
    inView.observe(section);
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    window.addEventListener("scroll", onScroll, { passive: true });
    if (fine) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    onScroll();

    const cancelIdle = whenIdle(async () => {
      try {
        const { mountHeroScene } = await import("./mount");
        if (cancelled) return;
        const mounted = await mountHeroScene(host, {
          compact: !fine || window.innerWidth < 768,
          finePointer: fine,
          onFrame,
          onContext: (lost) => {
            section.dataset.state = lost ? "" : "live";
          },
        });
        if (cancelled) {
          mounted.dispose();
          return;
        }
        scene = mounted;
        measure();
        scene.setProgress(progress, true);
        await scene.ready;
        if (!cancelled) reveal();
      } catch (error) {
        // The drawing stays on screen; the page loses nothing but the metal.
        console.warn("3D hero unavailable:", error);
        scene?.dispose();
        scene = null;
        section.dataset.static = "";
      }
    });

    return () => {
      cancelled = true;
      cancelIdle();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      resize.disconnect();
      inView.disconnect();
      scene?.dispose();
      delete section.dataset.state;
      delete section.dataset.static;
      section.style.removeProperty("--fade");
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
