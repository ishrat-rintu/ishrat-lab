"use client";

import { useEffect, useRef, useState } from "react";
import { useMediaQuery, useReducedMotion } from "@/lib/useMediaQuery";
import { hasWebGL } from "@/lib/webgl";
import type { PinField } from "./pins";
import { MAX_LENGTH, clean, raster } from "./raster";
import styles from "./lab.module.css";

const START = "RINTU";

/** The pin field and its controls. The drawn version stands in until (or unless) 3D loads. */
export default function Field() {
  const [word, setWord] = useState(START);
  const [live, setLive] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<PinField | null>(null);
  const latest = useRef(START);
  const still = useReducedMotion();
  const narrow = useMediaQuery("(max-width: 47.99rem)");
  const cols = narrow ? 48 : 64;
  const rows = narrow ? 24 : 32;

  // Build the 3D field when it is about to be seen.
  useEffect(() => {
    const element = host.current;
    if (!element || !hasWebGL()) return;
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;

    let cancelled = false;
    let loading = false;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        field.current?.setVisible(entry.isIntersecting);
        if (!entry.isIntersecting || field.current || loading) return;
        loading = true;
        try {
          const { createPinField } = await import("./pins");
          if (cancelled) return;
          field.current = createPinField(element, {
            cols,
            rows,
            still,
            onContext: (lost) => setLive(!lost),
          });
          field.current.setCells(raster(latest.current, cols, rows));
          setLive(true);
        } catch (error) {
          console.warn("3D pin field unavailable:", error);
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(element);

    return () => {
      cancelled = true;
      observer.disconnect();
      field.current?.dispose();
      field.current = null;
      setLive(false);
    };
  }, [cols, rows, still]);

  useEffect(() => {
    latest.current = word;
    field.current?.setCells(raster(word, cols, rows));
  }, [word, cols, rows]);

  const cells = raster(word, cols, rows);

  return (
    <div className={styles.field}>
      <div className={styles.stage} data-live={live}>
        <svg className={styles.drawn} viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
          {Array.from(cells, (on, index) => (
            <circle
              key={index}
              cx={(index % cols) + 0.5}
              cy={Math.floor(index / cols) + 0.5}
              r={on ? 0.42 : 0.16}
              data-on={on || undefined}
            />
          ))}
        </svg>
        <div ref={host} className={styles.canvas} />
      </div>

      <div className={styles.controls}>
        <label className={styles.word}>
          <span>Word</span>
          <input
            type="text"
            value={word}
            maxLength={MAX_LENGTH}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            onChange={(event) => setWord(clean(event.target.value))}
          />
        </label>
        {still ? null : (
          <button type="button" className="btn btn-line" disabled={!live} onClick={() => field.current?.wave()}>
            Send a wave
          </button>
        )}
        <p className="note" aria-live="polite">
          {word.trim() ? `The pins spell ${word.trim()}.` : "The pins are flat."}
          {live ? " Move across them to push them up." : ""}
        </p>
      </div>
    </div>
  );
}
