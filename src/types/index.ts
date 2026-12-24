export type ProjectCategory = "professional" | "research" | "independent" | "experiment";

export interface Project {
  /** Stable id, used in links such as /#ocmp. */
  slug: string;
  title: string;
  /** One line for lists. */
  line: string;
  category: ProjectCategory;
  description: string;
  technologies: string[];
  highlights?: string[];
  githubLink?: string;
  liveLink?: string;
  /** A web-archive copy, for a site that no longer responds. */
  archiveLink?: string;
  /** Employer the work was delivered at, so client work is not read as solo work. */
  builtAt?: string;
}

/** The undergraduate thesis. The site shows only the fields that are filled in. */
export interface Thesis {
  slug: string;
  title: string;
  /** The degree and institution it was written for. */
  context: string;
  method?: string;
  hardware?: string[];
  models?: string[];
  results?: string;
}

export interface Experience {
  role: string;
  company: string;
  period: string;
  description: string[];
}

export interface Education {
  degree: string;
  institution: string;
  period: string;
  location: string;
  result?: string;
  cgpa?: string;
  thesis?: string;
  coursework?: string[];
}

export interface Achievement {
  title: string;
  description: string;
  year?: string;
}

export interface Certification {
  title: string;
  issuer: string;
  year: string;
}

export interface SkillCategory {
  name: string;
  skills: string[];
}

export interface LeadershipActivity {
  role: string;
  organization: string;
  period: string;
  description: string;
}
