"use client";

import { useState, type ComponentType } from "react";
import Field from "@/app/components/lab/Field";
import { EXPERIMENTS, type ExperimentId } from "@/content/playground";
import Inspection from "./Inspection";
import ParticleField from "./ParticleField";
import styles from "./playground.module.css";

const VIEWS: Record<ExperimentId, ComponentType> = {
  particles: ParticleField,
  pins: Field,
  inspection: Inspection,
};

/** Only the chosen experiment is mounted, so only one canvas ever runs. */
export default function Experiments() {
  const [active, setActive] = useState<ExperimentId>(EXPERIMENTS[0].id);
  const current = EXPERIMENTS.find((experiment) => experiment.id === active)!;
  const View = VIEWS[active];

  return (
    <>
      <div className={styles.picker} role="group" aria-label="Experiments">
        {EXPERIMENTS.map((experiment) => (
          <button
            key={experiment.id}
            type="button"
            aria-pressed={active === experiment.id}
            onClick={() => setActive(experiment.id)}
          >
            {experiment.name}
          </button>
        ))}
      </div>
      <p className={styles.about} aria-live="polite">
        {current.text}
      </p>
      <View key={active} />
    </>
  );
}
