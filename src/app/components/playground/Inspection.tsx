"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HEIGHT, HOLES, HOLE_RADIUS, WIDTH, inspect, makePart } from "./inspect";
import styles from "./playground.module.css";

const FLAW = "#ff6b4a";

export default function Inspection() {
  const [part, setPart] = useState(1);
  const [threshold, setThreshold] = useState(112);
  const [showMask, setShowMask] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pixels = useMemo(() => makePart(part), [part]);
  const result = useMemo(() => inspect(pixels, threshold), [pixels, threshold]);
  const flaws = result.regions.filter((region) => !region.hole);
  const holes = result.regions.length - flaws.length;
  const passed = !flaws.length && holes === HOLES.length;

  const found = flaws.length === 1 ? "1 flaw found" : `${flaws.length || "No"} flaws found`;
  const missing = holes < HOLES.length ? `, ${HOLES.length - holes} expected holes not recognised` : "";
  const verdict = `Part ${part}: ${found}${missing}. ${passed ? "Passed." : "Rejected."}`;

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const image = context.createImageData(WIDTH, HEIGHT);
    for (let i = 0; i < pixels.length; i++) {
      const value = showMask ? (result.dark[i] ? 255 : 12) : pixels[i];
      image.data.set([value, value, value, 255], i * 4);
    }
    context.putImageData(image, 0, 0);

    context.lineWidth = 2;
    context.setLineDash([4, 4]);
    context.strokeStyle = "#8f9dff";
    for (const hole of HOLES) {
      context.beginPath();
      context.arc(hole.x, hole.y, HOLE_RADIUS + 6, 0, Math.PI * 2);
      context.stroke();
    }
    context.setLineDash([]);
    context.strokeStyle = FLAW;
    for (const region of result.regions) {
      if (region.hole) continue;
      context.strokeRect(
        region.left - 5,
        region.top - 5,
        region.right - region.left + 10,
        region.bottom - region.top + 10,
      );
    }
  }, [pixels, result, showMask]);

  return (
    <div className={styles.board}>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className={styles.part}
        role="img"
        aria-label={`Drawn metal plate with four mounting holes. ${verdict}`}
      />
      <div className={styles.foot}>
        <p className={styles.verdict} data-passed={passed} aria-live="polite">
          {verdict}
        </p>
        <div className={styles.controls}>
          <button type="button" className="btn btn-solid" onClick={() => setPart((n) => n + 1)}>
            Next part
          </button>
          <button type="button" className="btn btn-line" aria-pressed={showMask} onClick={() => setShowMask(!showMask)}>
            {showMask ? "Show the part" : "Show the threshold mask"}
          </button>
          <label className={styles.range}>
            <span>
              Threshold <output>{threshold}</output>
            </span>
            <input
              type="range"
              min={40}
              max={176}
              value={threshold}
              onChange={(event) => setThreshold(Number(event.target.value))}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
