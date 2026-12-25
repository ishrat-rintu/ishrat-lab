"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** GSAP is not needed to paint the page, so it is fetched just after. */
async function loadGsap() {
  const [{ gsap }, { ScrollTrigger }, { SplitText }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
    import("gsap/SplitText"),
  ]);
  gsap.registerPlugin(ScrollTrigger, SplitText);
  return { gsap, ScrollTrigger, SplitText };
}

type Gsap = Awaited<ReturnType<typeof loadGsap>>;

/**
 * One place that drives page motion from data attributes, so sections can stay
 * server components:
 *
 *   data-reveal="lines"  headings rise line by line
 *   data-reveal="rise"   blocks fade up
 *   data-reveal="mask"   media is uncovered; a child [data-reveal-inner] settles
 *   data-reveal="rule"   a hairline draws from the left
 *   data-parallax="8"    drifts by ±8% while crossing the viewport
 *   data-scrub           sets --p from 0 to 1 as the element is scrolled past
 *   data-magnetic        leans toward a fine pointer
 *
 * Nothing is hidden by CSS: without JavaScript, or with reduced motion, every
 * element is simply shown. Elements already on screen are never hidden.
 */
export default function MotionRoot() {
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    let stop = () => {};
    loadGsap().then(
      (gsap) => {
        if (!cancelled) stop = animate(gsap);
      },
      // Without it every element is simply shown.
      (error) => console.warn("Page motion unavailable:", error),
    );
    return () => {
      cancelled = true;
      stop();
    };
  }, [pathname]);

  return null;
}

/** Wires up the data attributes on the current page; returns the undo. */
function animate({ gsap, ScrollTrigger, SplitText }: Gsap) {
  const media = gsap.matchMedia();

  media.add("(prefers-reduced-motion: no-preference)", () => {
    const fold = window.innerHeight * 0.9;
    const waiting = (selector: string) =>
      gsap.utils
        .toArray<HTMLElement>(selector)
        .filter((element) => element.getBoundingClientRect().top > fold);

    const rise = waiting('[data-reveal="rise"]');
    if (rise.length) {
      // opacity rather than visibility keeps the text readable by assistive tech.
      gsap.set(rise, { opacity: 0, y: 32 });
      ScrollTrigger.batch(rise, {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: "power3.out",
            stagger: 0.08,
            overwrite: true,
            clearProps: "transform",
          }),
      });
    }

    const splits = waiting('[data-reveal="lines"]').map((element) =>
      SplitText.create(element, {
        type: "lines",
        mask: "lines",
        linesClass: "split-line",
        aria: "none",
        autoSplit: true,
        onSplit: (split) =>
          gsap.from(split.lines, {
            yPercent: 112,
            duration: 1.1,
            ease: "power4.out",
            stagger: 0.09,
            scrollTrigger: { trigger: element, start: "top 88%", once: true },
          }),
      }),
    );

    waiting('[data-reveal="mask"]').forEach((element) => {
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: element, start: "top 85%", once: true },
      });
      timeline.fromTo(
        element,
        { clipPath: "inset(14% 8% 14% 8%)", opacity: 0 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          opacity: 1,
          duration: 1.2,
          ease: "power4.inOut",
          clearProps: "clipPath",
        },
      );
      const inner = element.querySelector("[data-reveal-inner]");
      if (inner) {
        timeline.from(inner, { scale: 1.16, duration: 1.6, ease: "power3.out" }, 0);
      }
    });

    waiting('[data-reveal="rule"]').forEach((element) => {
      gsap.from(element, {
        scaleX: 0,
        transformOrigin: "left center",
        duration: 1.2,
        ease: "power3.inOut",
        scrollTrigger: { trigger: element, start: "top 92%", once: true },
      });
    });

    gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((element) => {
      const amount = Number(element.dataset.parallax) || 6;
      gsap.fromTo(
        element,
        { yPercent: -amount },
        {
          yPercent: amount,
          ease: "none",
          scrollTrigger: {
            trigger: element.parentElement ?? element,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );
    });

    const scrubbed = gsap.utils.toArray<HTMLElement>("[data-scrub]");
    const write = (element: HTMLElement, progress: number) =>
      element.style.setProperty("--p", progress.toFixed(4));
    scrubbed.forEach((element) => {
      ScrollTrigger.create({
        trigger: element,
        start: "top 85%",
        end: "bottom 55%",
        onUpdate: (self) => write(element, self.progress),
        onRefresh: (self) => write(element, self.progress),
      });
    });

    return () => {
      splits.forEach((split) => split.revert());
      // CSS reads var(--p, 1), so removing it shows the finished state.
      scrubbed.forEach((element) => element.style.removeProperty("--p"));
    };
  });

  media.add(
    "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
    () => {
      let magnet: HTMLElement | null = null;

      const release = () => {
        if (!magnet) return;
        gsap.to(magnet, { x: 0, y: 0, duration: 0.6, ease: "power3.out" });
        magnet = null;
      };

      const onMove = (event: PointerEvent) => {
        const target = event.target instanceof Element ? event.target : null;

        const nextMagnet = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
        if (nextMagnet !== magnet) release();
        magnet = nextMagnet;
        if (magnet) {
          const box = magnet.getBoundingClientRect();
          const offsetX = Number(gsap.getProperty(magnet, "x"));
          const offsetY = Number(gsap.getProperty(magnet, "y"));
          gsap.to(magnet, {
            x: (event.clientX - (box.left - offsetX + box.width / 2)) * 0.22,
            y: (event.clientY - (box.top - offsetY + box.height / 2)) * 0.3,
            duration: 0.4,
            ease: "power3.out",
            overwrite: "auto",
          });
        }
      };

      document.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", release);
      window.addEventListener("scroll", release, { passive: true });

      return () => {
        release();
        document.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", release);
        window.removeEventListener("scroll", release);
      };
    },
  );

  // Expanding a <details>, or a project in the Work list, moves everything below it.
  let frame = 0;
  const onToggle = (event: Event) => {
    // The menu dialog moves nothing below it, and refreshing as it closes would
    // cancel the scroll its link has just started.
    if (event.target instanceof HTMLDialogElement) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => ScrollTrigger.refresh());
  };
  document.addEventListener("toggle", onToggle, true);
  document.addEventListener("layoutchange", onToggle);

  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("toggle", onToggle, true);
    document.removeEventListener("layoutchange", onToggle);
    media.revert();
  };
}
