"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/useMediaQuery";
import { MIN_HEIGHT_3D, canRender3D, whenIdle } from "@/lib/webgl";
import { WORLD_LAYERS, WORLD_STATE, litLayers, type WorldState } from "./events";
import { riseAt, smooth } from "./geometry";
import { ROOM_IDS, WORD_STRIDE, type Ground, type WorldPose } from "./journey";
import type { WorldScene } from "./scene";
import styles from "./world.module.css";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The surface a section paints, which decides how the space is drawn over it. */
function groundOf(section: HTMLElement): Ground {
  if (section.classList.contains("surface-blue")) return 2;
  if (section.classList.contains("surface-sheet")) return 1;
  return document.documentElement.dataset.theme === "light" ? 1 : 0;
}

/** Blocks that slide into place (MotionRoot), so their words are not yet where they will be. */
const SLIDING = '[data-reveal="rise"], [data-reveal="lines"]';

/** The boxes of everything to be read inside `root`, relative to a point. */
function wordsIn(root: Element, originX: number, originY: number, into: number[]) {
  const push = (left: number, top: number, width: number, height: number) => {
    if (width > 2 && height > 2) into.push(left - originX, top - originY, width, height, 1);
  };
  const add = (rect: DOMRect) => push(rect.left, rect.top, rect.width, rect.height);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || node.parentElement?.closest(`.sr-only, ${SLIDING}`)) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) add(rect);
  }
  // Fields, and graphics that are read like text.
  for (const element of root.querySelectorAll("input, textarea, [data-quiet]")) add(element.getBoundingClientRect());
  // Offsets come from layout alone, so they give where a sliding block comes to rest.
  for (const element of root.querySelectorAll<HTMLElement>(SLIDING)) {
    let left = -window.scrollX;
    let top = -window.scrollY;
    for (let at: Element | null = element; at instanceof HTMLElement; at = at.offsetParent) {
      left += at.offsetLeft;
      top += at.offsetTop;
    }
    push(left, top, element.offsetWidth, element.offsetHeight);
  }
}

/**
 * The one 3D space behind the home page. It reads where the page is scrolled to
 * and tells the scene; the scene decides what that looks like (journey.ts).
 * With reduced motion, data saver, no WebGL or a short screen it does nothing,
 * and the page keeps its drawn hero and plain sections.
 */
export default function World() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const host = ref.current;
    if (!host || reduced) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = document.getElementById("top");
    const stage = hero?.querySelector<HTMLElement>('[data-hero="stage"]');
    const drawing = hero?.querySelector<HTMLElement>('[data-hero="frame"]');
    if (!hero || !stage || !drawing || window.innerHeight < MIN_HEIGHT_3D || !canRender3D()) return;

    const rooms = ROOM_IDS.map((id) => document.getElementById(id)).filter((section) => section !== null);
    const footer = document.querySelector<HTMLElement>("body > footer");
    let scene: WorldScene | null = null;
    let cancelled = false;
    let sent = "";
    // Positions on the page, so scrolling never has to measure.
    let page = {
      heroTop: 0,
      heroHeight: 0,
      stageHeight: 0,
      footerTop: Infinity,
      rooms: [] as { top: number; height: number; ground: Ground }[],
      words: [] as number[],
      heroWords: [] as number[],
    };

    const announce = (state: WorldState) => {
      host.toggleAttribute("data-live", state === "live");
      window.dispatchEvent(new CustomEvent<WorldState>(WORLD_STATE, { detail: state }));
    };

    const read = (): WorldPose => {
      const y = window.scrollY;
      const screen = window.innerHeight;
      const focus = y + screen / 2;
      const pinned = page.heroHeight - page.stageHeight;
      const progress = pinned > 0 ? clamp((y - page.heroTop) / pinned) : 0;

      let room = 0;
      let drift = 0;
      const bands: WorldPose["bands"] = [];
      for (const section of page.rooms) {
        // Each boundary crossing the screen carries the camera one room further.
        room += smooth(section.top - screen / 2, section.top + screen / 2, focus);
        drift += clamp((focus - section.top) / section.height);
        const top = section.top - y;
        const bottom = top + section.height;
        if (section.ground && bottom > 0 && top < host.clientHeight && bands.length < 4) {
          bands.push([top, bottom, section.ground]);
        }
      }

      let sheet: WorldPose["sheet"] = null;
      const rise = riseAt(progress);
      const heroBottom = page.heroTop + page.heroHeight - y;
      if (rise > 0 && heroBottom > 0) {
        const top = Math.min(0, heroBottom - page.stageHeight);
        const inset = (1 - rise) / 2;
        const width = host.clientWidth;
        sheet = [width * inset, top + page.stageHeight * inset, width * (1 - inset), top + page.stageHeight * (1 - inset)];
      }

      const words: number[] = [];
      const onScreen = (source: number[], shift: number, strength: number) => {
        for (let i = 0; i < source.length; i += WORD_STRIDE) {
          const top = source[i + 1] - shift;
          if (top + source[i + 3] > 0 && top < screen) {
            words.push(source[i], top, source[i + 2], source[i + 3], strength);
          }
        }
      };
      onScreen(page.words, y, 1);
      // The hero's words are pinned with it, and fade out as the walk begins.
      const reading = 1 - smooth(0.05, 0.13, progress);
      if (reading > 0 && heroBottom > 0) onScreen(page.heroWords, 0, reading);

      return {
        hero: progress,
        room,
        drift,
        footer: clamp((y + screen - page.footerTop) / (screen * 1.2)),
        bands,
        sheet,
        words,
      };
    };

    const measure = () => {
      if (!scene) return;
      const y = window.scrollY;
      const box = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top + y, height: rect.height };
      };
      const heroBox = box(hero);
      const stageBox = stage.getBoundingClientRect();
      const words: number[] = [];
      for (const root of footer ? [...rooms, footer] : rooms) wordsIn(root, 0, -y, words);
      const heroWords: number[] = [];
      for (const part of stage.querySelectorAll('[data-hero="exit"]')) {
        wordsIn(part, stageBox.left, stageBox.top, heroWords);
      }
      page = {
        words,
        heroWords,
        heroTop: heroBox.top,
        heroHeight: heroBox.height,
        stageHeight: stage.offsetHeight,
        footerTop: footer ? box(footer).top : Infinity,
        rooms: rooms.map((section) => ({ ...box(section), ground: groundOf(section) })),
      };

      const rest = drawing.getBoundingClientRect();
      const layout = {
        width: host.clientWidth,
        height: host.clientHeight,
        dpr: window.devicePixelRatio || 1,
        rest: { x: rest.left - stageBox.left, y: rest.top - stageBox.top, w: rest.width, h: rest.height },
      };
      scene.setPose(read());
      // Resizing the canvas is not free: only when something about it changed.
      const next = JSON.stringify(layout);
      if (next !== sent) {
        sent = next;
        scene.setLayout(layout);
      }
    };

    const onScroll = () => scene?.setPose(read());
    // Tabs, filters and panels move words without moving the page's height.
    let later = 0;
    const remeasure = () => {
      window.clearTimeout(later);
      later = window.setTimeout(measure, 250);
    };
    const onPointer = (event: PointerEvent) =>
      scene?.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    const onLeave = () => scene?.setPointer(0, 0);
    const onLayers = () => scene?.setLayers(litLayers());
    const onVisibility = () => scene?.setVisible(!document.hidden);
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // Sections grow and shrink as panels open, and change surface with the theme.
    const resize = new ResizeObserver(measure);
    const theme = new MutationObserver(measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("click", remeasure);
    window.addEventListener("keyup", remeasure);
    window.addEventListener(WORLD_LAYERS, onLayers);
    document.addEventListener("visibilitychange", onVisibility);
    if (fine) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    const cancelIdle = whenIdle(async () => {
      try {
        const { mountWorld } = await import("./mount");
        if (cancelled) return;
        const mounted = await mountWorld(host, {
          compact: !fine || window.innerWidth < 768,
          onContext: (lost) => announce(lost ? "lost" : "live"),
        });
        if (cancelled) {
          mounted.dispose();
          return;
        }
        scene = mounted;
        scene.setLayers(litLayers());
        measure();
        scene.setPose(read(), true);
        resize.observe(document.body);
        resize.observe(drawing);
        theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
        await scene.ready;
        if (!cancelled) announce("live");
      } catch (error) {
        // The drawing stays on screen; the page loses nothing but the space.
        console.warn("3D space unavailable:", error);
        scene?.dispose();
        scene = null;
        announce("failed");
      }
    });

    return () => {
      cancelled = true;
      cancelIdle();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("click", remeasure);
      window.removeEventListener("keyup", remeasure);
      window.clearTimeout(later);
      window.removeEventListener(WORLD_LAYERS, onLayers);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      resize.disconnect();
      theme.disconnect();
      scene?.dispose();
      host.removeAttribute("data-live");
    };
  }, [reduced]);

  return <div ref={ref} className={styles.world} data-world aria-hidden="true" />;
}
