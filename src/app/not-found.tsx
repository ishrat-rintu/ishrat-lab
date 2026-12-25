import type { Metadata } from "next";
import Link from "next/link";
import { MarkDrawing } from "@/app/components/hero/Drawing";
import { personalInfo } from "@/data";
import styles from "@/app/components/chrome/chrome.module.css";

export const metadata: Metadata = { title: `Page not found | ${personalInfo.name}` };

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className={`surface-graphite ${styles.missing}`}>
      <div className="wrap">
        {/* The frames with nothing running through them. */}
        <MarkDrawing className={styles.missingDrawing} />
        <h1 className="heading-section">Page not found</h1>
        <p className="lead">The address may be wrong, or the page has moved.</p>
        <Link className="btn btn-solid" href="/">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
