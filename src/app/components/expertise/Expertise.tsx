import SectionHeading from "@/app/components/ui/SectionHeading";
import { COPY } from "@/content/copy";
import { projects, skills } from "@/data";
import Board, { type Category } from "./Board";
import styles from "./expertise.module.css";

/** data.ts writes Express two ways. */
const ALIASES: Record<string, string[]> = { "Express.js": ["Express.js", "Express"] };

// Listed, but not linked: the project stacks name them too rarely to mean anything.
const UNLINKED = new Set(["JavaScript", "TypeScript"]);

// Architecture work, matched to the projects whose description or stack shows it.
const ARCHITECTURE: [string, string[]][] = [
  ["Role-based access", ["OCMP", "Restaurant Management System", "Job Portal"]],
  ["Real-time messaging", ["Farrior Homes"]],
  ["Event-driven workflows", ["Farrior Homes"]],
  ["Subscription models", ["OCMP", "Farrior Homes", "Renewably Energy"]],
  ["Payment integration", ["Restaurant Management System", "Farrior Homes", "Zilky Wipes", "Car Doctor"]],
  ["REST APIs", ["OCMP", "Restaurant Management System", "Explore Ease", "Job Portal"]],
  ["Database design", ["OCMP", "Restaurant Management System"]],
];

const usedIn = (technology: string) => {
  if (UNLINKED.has(technology)) return [];
  const names = ALIASES[technology] ?? [technology];
  return projects.filter((p) => p.technologies.some((t) => names.includes(t))).map((p) => p.title);
};

const RENAMED: Record<string, string> = { Database: "Databases", "AI / ML": "AI and machine learning", Tools: "Development tools" };

export default function Expertise() {
  const soft = skills.find((category) => category.name === "Soft Skills");
  const categories: Category[] = [
    ...skills
      .filter((category) => category.name !== "Soft Skills")
      .map((category) => ({
        name: RENAMED[category.name] ?? category.name,
        items: category.skills.map((name) => ({ name, projects: usedIn(name) })),
      })),
    {
      name: "System architecture",
      items: ARCHITECTURE.map(([name, list]) => ({ name, projects: list })),
    },
    // Last, and never linked: no project can prove these.
    ...(soft ? [{ name: "Soft skills", items: soft.skills.map((name) => ({ name, projects: [] })) }] : []),
  ];

  return (
    <section id="expertise" className={`section ${styles.expertise}`} aria-labelledby="expertise-title">
      <div className="wrap">
        <SectionHeading id="expertise-title" title={COPY.sections.expertise.heading}>
          <p>{COPY.sections.expertise.text}</p>
        </SectionHeading>
        <Board categories={categories} projects={projects.map(({ title, slug }) => ({ title, slug }))} />
      </div>
    </section>
  );
}
