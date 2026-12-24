"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, CircleDot, Magnet, MoveUpRight, Pause, Play, RotateCcw, Sparkles, Zap } from "lucide-react";
import { useReducedMotion } from "@/lib/useMediaQuery";
import styles from "./playground.module.css";

const MODES = [
  { id: "attract", label: "Attract", icon: Magnet, description: "Gather a tiny universe around your cursor." },
  { id: "repel", label: "Repel", icon: MoveUpRight, description: "Make waves. Give the particles a little space." },
  { id: "orbit", label: "Orbit", icon: CircleDot, description: "Become the center of a swirling constellation." },
] as const;

type Mode = (typeof MODES)[number]["id"];
type Particle = { x: number; y: number; vx: number; vy: number; radius: number; color: number };

const COUNT = 100;
const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-0.05, 0],
  ArrowRight: [0.05, 0],
  ArrowUp: [0, -0.05],
  ArrowDown: [0, 0.05],
};

/** The original playground: a particle field you push around. */
export default function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: 0.5, y: 0.5, active: false });
  const burstWaiting = useRef(false);
  const kept = useRef({ particles: [] as Particle[], width: 1, height: 1, reset: 0 });
  const [mode, setMode] = useState<Mode>("attract");
  const [choice, setChoice] = useState<boolean | null>(null);
  const [reset, setReset] = useState(0);
  const still = useReducedMotion();
  // Starts paused for visitors who ask for less motion, until they press Play.
  const paused = choice ?? still;
  const selected = MODES.find((item) => item.id === mode)!;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let { width, height } = kept.current;
    let frame = 0;
    let lastTime = 0;
    let inView = false;
    let particles = kept.current.reset === reset ? kept.current.particles : [];
    kept.current.reset = reset;
    let palette: string[] = [];
    let lineColor = "";
    let ink = "";
    let pulse = 0;
    let font = "10px monospace";

    const readTheme = () => {
      const light = document.documentElement.dataset.theme === "light";
      palette = light ? ["#087f65", "#2963cf", "#8461c2"] : ["#5ee8bc", "#77b4ff", "#b7a3ff"];
      lineColor = light ? "36, 104, 87" : "110, 186, 163";
      ink = light ? "#4b6359" : "#8eb9a6";
      font = `10px ${getComputedStyle(canvas).fontFamily}`;
    };
    readTheme();

    const seed = () => {
      particles = Array.from({ length: COUNT }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        radius: 1.5 + Math.random() * 1.8,
        color: i % 3,
      }));
      kept.current.particles = particles;
    };

    const draw = (time: number, update: boolean) => {
      const dt = lastTime ? Math.min((time - lastTime) / 16.67, 2) : 1;
      lastTime = time;
      const target = pointer.current;
      const cx = target.x * width;
      const cy = target.y * height;
      context.clearRect(0, 0, width, height);

      // A quiet coordinate grid gives the particles a sense of scale.
      context.fillStyle = `rgba(${lineColor}, 0.16)`;
      for (let x = 24; x < width; x += 32) {
        for (let y = 24; y < height; y += 32) {
          context.beginPath();
          context.arc(x, y, 0.7, 0, Math.PI * 2);
          context.fill();
        }
      }

      if (update && burstWaiting.current) {
        for (const p of particles) {
          const angle = Math.atan2(p.y - cy, p.x - cx);
          const force = 5 + Math.random() * 5;
          p.vx += Math.cos(angle) * force;
          p.vy += Math.sin(angle) * force;
        }
        burstWaiting.current = false;
        pulse = 1;
      }

      if (update) {
        for (const p of particles) {
          if (target.active || mode === "orbit") {
            const dx = cx - p.x;
            const dy = cy - p.y;
            const distance = Math.max(Math.hypot(dx, dy), 12);
            const reach = Math.min(width, height) * 0.8;
            const force = Math.max(0, 1 - distance / reach) * 0.28;
            if (mode === "orbit") {
              p.vx += ((dx / distance) * 0.09 - (dy / distance) * force * 1.8) * dt;
              p.vy += ((dy / distance) * 0.09 + (dx / distance) * force * 1.8) * dt;
            } else {
              const direction = mode === "repel" ? -1 : 1;
              p.vx += (dx / distance) * force * direction * dt;
              p.vy += (dy / distance) * force * direction * dt;
            }
          }
          const damping = Math.pow(0.992, dt);
          p.vx *= damping;
          p.vy *= damping;
          const speed = Math.hypot(p.vx, p.vy);
          if (speed > 7) {
            p.vx *= 7 / speed;
            p.vy *= 7 / speed;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < p.radius || p.x > width - p.radius) {
            p.vx *= -1;
            p.x = Math.max(p.radius, Math.min(width - p.radius, p.x));
          }
          if (p.y < p.radius || p.y > height - p.radius) {
            p.vy *= -1;
            p.y = Math.max(p.radius, Math.min(height - p.radius, p.y));
          }
        }
      }

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < 85) {
            context.strokeStyle = `rgba(${lineColor}, ${(1 - distance / 85) * 0.28})`;
            context.lineWidth = 0.8;
            context.beginPath();
            context.moveTo(a.x, a.y);
            context.lineTo(b.x, b.y);
            context.stroke();
          }
        }
        context.fillStyle = palette[a.color];
        context.beginPath();
        context.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
        context.fill();
      }

      if (target.active || mode === "orbit" || pulse > 0) {
        context.strokeStyle = `rgba(${lineColor}, 0.45)`;
        context.lineWidth = 1;
        context.beginPath();
        context.arc(cx, cy, 20 + pulse * 65, 0, Math.PI * 2);
        context.stroke();
        context.beginPath();
        context.moveTo(cx - 5, cy);
        context.lineTo(cx + 5, cy);
        context.moveTo(cx, cy - 5);
        context.lineTo(cx, cy + 5);
        context.stroke();
      }
      if (update) pulse = Math.max(0, pulse - 0.025 * dt);
      context.fillStyle = ink;
      context.font = font;
      context.fillText("FIELD / 01", 20, height - 20);
    };

    const tick = (time: number) => {
      frame = 0;
      if (!inView || paused || document.hidden) return;
      draw(time, true);
      frame = requestAnimationFrame(tick);
    };
    const resume = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      draw(performance.now(), false);
      if (inView && !paused && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const oldWidth = width;
      const oldHeight = height;
      width = Math.max(bounds.width, 1);
      height = Math.max(bounds.height, 1);
      kept.current.width = width;
      kept.current.height = height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!particles.length) seed();
      else
        particles.forEach((p) => {
          p.x *= width / oldWidth;
          p.y *= height / oldHeight;
        });
      resume();
    };

    const resizes = new ResizeObserver(resize);
    resizes.observe(canvas);
    const sightings = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      resume();
    });
    sightings.observe(canvas);
    const themes = new MutationObserver(() => {
      readTheme();
      resume();
    });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("visibilitychange", resume);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      sightings.disconnect();
      themes.disconnect();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [mode, paused, reset]);

  const burst = () => {
    burstWaiting.current = true;
    setChoice(false);
  };

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: (event.clientX - bounds.left) / bounds.width,
      y: (event.clientY - bounds.top) / bounds.height,
      active: true,
    };
  };
  const release = () => {
    pointer.current.active = false;
  };

  return (
    <div className={styles.board}>
      <div className={styles.split}>
        <div className={styles.side}>
          <p className={styles.sideTitle}>
            <Sparkles size={18} aria-hidden="true" /> Make a little magic.
          </p>
          <p className="note">Choose your force</p>
          <div className={styles.modes} role="group" aria-label="Particle force">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
                <Icon size={17} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          <p className={styles.description} aria-live="polite">
            {selected.description}
          </p>
          <div className={styles.run}>
            <button type="button" className="btn btn-solid" onClick={burst}>
              <Zap size={16} aria-hidden="true" /> Send a burst
            </button>
            <div>
              <button type="button" className="btn btn-line" onClick={() => setChoice(!paused)}>
                {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                {paused ? "Play" : "Pause"}
              </button>
              <button
                type="button"
                className="btn btn-line"
                onClick={() => {
                  pointer.current = { x: 0.5, y: 0.5, active: false };
                  burstWaiting.current = false;
                  setReset((key) => key + 1);
                }}
              >
                <RotateCcw size={14} aria-hidden="true" /> Reset
              </button>
            </div>
          </div>
        </div>

        <div className={styles.field}>
          <div className={styles.fieldHead}>
            <span>Your tiny universe</span>
            <span className={styles.status} data-live={!paused}>
              {paused ? "Paused" : "Live"}
            </span>
          </div>
          <canvas
            ref={canvasRef}
            tabIndex={0}
            role="application"
            aria-label="Interactive particle field"
            aria-describedby="particle-instructions"
            className={styles.canvas}
            onPointerMove={point}
            onPointerDown={point}
            // Click, not pointer down: a finger that is only scrolling must not burst.
            onClick={burst}
            onPointerLeave={release}
            onPointerUp={(event) => {
              if (event.pointerType !== "mouse") release();
            }}
            onPointerCancel={release}
            onBlur={release}
            onKeyDown={(event) => {
              const step = STEPS[event.key];
              if (step) {
                event.preventDefault();
                pointer.current = {
                  x: Math.max(0, Math.min(1, pointer.current.x + step[0])),
                  y: Math.max(0, Math.min(1, pointer.current.y + step[1])),
                  active: true,
                };
              } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                burst();
              }
            }}
          />
        </div>
      </div>
      <div className={styles.foot}>
        <p id="particle-instructions">
          <ArrowDownToLine size={14} aria-hidden="true" /> Move or touch to explore. Click to burst. Keyboard:
          arrows and Enter.
        </p>
        <p>100 particles, endless possibilities</p>
      </div>
    </div>
  );
}
