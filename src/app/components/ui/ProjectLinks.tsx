import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/types";
import styles from "./ui.module.css";

interface ProjectLinksProps {
  project: Project;
  /** Overrides for the visible link text. */
  liveLabel?: string;
  sourceLabel?: string;
}

/** Only links that exist; each one names its project for screen readers. */
export default function ProjectLinks({
  project,
  liveLabel = "Visit live site",
  sourceLabel = "View source",
}: ProjectLinksProps) {
  const links = [
    { href: project.liveLink, label: liveLabel },
    { href: project.githubLink, label: sourceLabel },
    { href: project.archiveLink, label: "See archived site" },
  ].filter((link): link is { href: string; label: string } => Boolean(link.href));

  if (!links.length) return null;

  return (
    <ul className={styles.links}>
      {links.map((link) => (
        <li key={link.href}>
          <a className="link" href={link.href} target="_blank" rel="noreferrer">
            {link.label}
            <span className="sr-only">
              {" "}
              for {project.title} (opens in a new tab)
            </span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}
