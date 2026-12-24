import { ArrowUp, ArrowUpRight, Download } from "lucide-react";
import { RestDrawing } from "@/app/components/hero/Drawing";
import { GITHUB_URL, LINKEDIN_URL, RESUME_PATH } from "@/content/site";
import { personalInfo } from "@/data";
import styles from "./chrome.module.css";

/** The closed assembly returns, as a bookend to the first frame. */
export default function Footer() {
  return (
    <footer className={`surface-graphite ${styles.footer}`}>
      <div className={`wrap ${styles.footerGrid}`}>
        <RestDrawing className={styles.mark} />
        <div>
          <p className={styles.footerName}>{personalInfo.name}</p>
          <p className="note">
            {personalInfo.title}, {personalInfo.location}
          </p>
          <p className="note">Thoughtfully built with Next.js &amp; a little curiosity.</p>
        </div>
        <ul className={styles.footerLinks}>
          <li>
            <a className="link" href={RESUME_PATH} download>
              Résumé (PDF) <Download size={15} aria-hidden="true" />
            </a>
          </li>
          <li>
            <a className="link" href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub <span className="sr-only">(opens in a new tab)</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </li>
          <li>
            <a className="link" href={LINKEDIN_URL} target="_blank" rel="noreferrer">
              LinkedIn <span className="sr-only">(opens in a new tab)</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </li>
        </ul>
        <a className={`link ${styles.toTop}`} href="#top">
          Back to top <ArrowUp size={15} aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
