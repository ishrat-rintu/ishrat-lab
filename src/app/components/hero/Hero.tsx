import { Download } from "lucide-react";
import { COPY } from "@/content/copy";
import { LAYERS } from "@/content/layers";
import { GITHUB_URL, LINKEDIN_URL, RESUME_PATH } from "@/content/site";
import { personalInfo } from "@/data";
import { ExplodedDrawing, RestDrawing } from "./Drawing";
import HeroStage from "./HeroStage";
import styles from "./hero.module.css";

export default function Hero() {
  const [first, second] = COPY.hero.headline.split(/(?<=,)\s+/);

  return (
    <HeroStage>
      <div className={styles.stage} data-hero="stage">
        <div className={styles.sheet} data-hero="sheet" aria-hidden="true" />
        <div className={styles.frame} data-hero="frame">
          <RestDrawing className={styles.rest} />
        </div>
        <div className={styles.canvas} data-hero="canvas" aria-hidden="true" />
        <div className={styles.scrim} data-hero="exit" aria-hidden="true" />

        <h1 id="hero-title" className={styles.headline} data-hero="exit">
          <span className="sr-only">
            {personalInfo.name}, {personalInfo.title}.{" "}
          </span>
          <span className={styles.line}>{first}</span> <span className={styles.line}>{second}</span>
        </h1>

        <div className={styles.titleBlock} data-hero="exit">
          <div className={styles.who}>
            <p className={styles.name}>{personalInfo.name}</p>
            <p className={styles.role}>
              <span>{personalInfo.title}</span>
              <span>{personalInfo.location}</span>
            </p>
            <p className={styles.profiles}>
              <a className="link" href={GITHUB_URL} target="_blank" rel="noreferrer">
                GitHub<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <a className="link" href={LINKEDIN_URL} target="_blank" rel="noreferrer">
                LinkedIn<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <a className="link" href={RESUME_PATH} download>
                Résumé (PDF) <Download size={15} aria-hidden="true" />
              </a>
            </p>
          </div>
          <p className={styles.intro}>{COPY.hero.intro}</p>
          <div className={styles.actions}>
            <a className="btn btn-solid" href="#work" data-magnetic>
              {COPY.hero.primaryAction}
            </a>
            <a className="link" href="#contact">
              {COPY.hero.secondaryAction}
            </a>
          </div>
        </div>

        <ol className={styles.labels} aria-label="The five layers of a product">
          {LAYERS.map((layer) => (
            <li key={layer.id} data-hero="label">
              <strong>{layer.name}</strong>
              <span>{layer.tools.join(", ")}</span>
            </li>
          ))}
        </ol>
        <div className={styles.cutter} data-hero="cutter" aria-hidden="true" />
      </div>

      {/* Without motion or WebGL, the same five layers as a drawing and a list. */}
      <div className={styles.static}>
        <div className="wrap">
          <ExplodedDrawing className={styles.exploded} />
          <ol aria-label="The five layers of a product">
            {LAYERS.map((layer) => (
              <li key={layer.id}>
                <strong>{layer.name}</strong>
                <span className="note">{layer.tools.join(", ")}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </HeroStage>
  );
}
