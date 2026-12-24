import type { BuildNote } from "@/app/components/ui/BuildNotes";
import { layersFor, type LayerId } from "@/content/layers";
import { projects } from "@/data";
import type { Project } from "@/types";

export type FeaturedSlug =
  | "ocmp"
  | "farrior-homes"
  | "prepcart"
  | "restaurant"
  | "explore-ease"
  | "echosphere";

export interface FeaturedProject {
  slug: FeaturedSlug;
  title: string;
  /** One line, for the contents index. */
  line: string;
  /** Two sentences at most, under the room title. */
  summary: string;
  project: Project;
  layers: LayerId[];
  notes: BuildNote[];
}

/*
 * The breakdowns state only what data.ts, the public pages or the project's
 * repository show. A heading with nothing verifiable under it is left out.
 */
const feature = (
  slug: FeaturedSlug,
  title: string,
  line: string,
  summary: string,
  notes: BuildNote[],
): FeaturedProject => {
  const project = projects.find((entry) => entry.title === title);
  if (!project) throw new Error(`data.ts has no project titled "${title}"`);
  return {
    slug,
    title,
    line,
    summary,
    project,
    layers: layersFor(project.technologies),
    notes: [...notes, { label: "Stack", text: project.technologies.join(", ") }],
  };
};

/** In the order they are shown. */
export const featured: FeaturedProject[] = [
  feature(
    "ocmp",
    "OCMP",
    "Compliance software for UK road transport operators.",
    "A compliance workspace for haulage operators and transport managers in UK road transport.",
    [
      { label: "Problem", text: "Keeping vehicles, drivers, training, documents and deadlines in order can turn into a paperwork maze." },
      { label: "Solution", text: "The product offers HGV maintenance planning (PMIs, MOTs, brake tests and recurring tasks), a driver training matrix, an interaction register, and fleet and personnel records." },
      { label: "Architecture", text: "A Next.js frontend and NestJS API on MongoDB, with role-based access control and a subscription system." },
      { label: "Implementation", text: "I led architecture planning, API development, scenario-based backend testing and frontend optimization. The work covered linked records: drivers, vehicles, maintenance, repairs, tools, certifications and operations." },
      {
        label: "Decisions",
        text: [
          "I designed separate permissions for super admins, transport managers and standalone users.",
          "I built a custom role-based subscription model with a 7-day free trial.",
        ],
      },
    ],
  ),
  feature(
    "farrior-homes",
    "Farrior Homes",
    "A property platform with real-time chat and Stripe payments.",
    "A property-selling platform with real-time chat between users and features unlocked by subscription.",
    [
      { label: "Architecture", text: "A Next.js frontend and NestJS backend on MongoDB, with Socket.IO for chat, RabbitMQ for event-driven workflows and Stripe for payments." },
    ],
  ),
  feature(
    "prepcart",
    "Prepcart",
    "A meal platform with AI meal generation.",
    "AI meal generation and recommendations are part of the user flow in this meal-focused platform.",
    [{ label: "Architecture", text: "A Next.js frontend and NestJS backend on MongoDB, with OpenAI integration." }],
  ),
  feature(
    "restaurant",
    "Restaurant Management System",
    "Online ordering with customer and admin dashboards.",
    "Food Family is a restaurant ordering app. Customers can order from the menu and pay by card, and an admin manages the menu, orders and users.",
    [
      { label: "Solution", text: "Customers browse by category, keep a cart, pay through Stripe and leave reviews. The admin edits dishes, marks each order pending, completed or cancelled, and checks sales charts." },
      { label: "Architecture", text: "A React client and an Express API over MongoDB, with collections for users, menu, reviews, carts and payments. Firebase handles sign-in, the API issues a JWT and Stripe processes cards." },
      { label: "Implementation", text: "The server creates a Stripe PaymentIntent and the browser confirms it. The payment is then saved as a pending order and the paid items leave the cart. Revenue and per-category figures come from MongoDB aggregation, and Recharts draws the charts." },
      {
        label: "Decisions",
        text: ["The cart is stored on the server, not in the browser.", "The API uses the native MongoDB driver, with no ODM."],
      },
    ],
  ),
  feature(
    "explore-ease",
    "Explore Ease",
    "A travel planner that suggests places and estimates a budget split.",
    "A travel planner that uses machine learning to suggest places and estimate how a trip budget splits. A four-person team project, also known as Destination Diary.",
    [
      { label: "Solution", text: "The planner asks for a city, a type of place (hill, lake or historical), a budget in US dollars and a number of days. It suggests places to visit and estimates shares for accommodation, food, transport and activities." },
      { label: "Architecture", text: "A React client with Firebase sign-in, an Express and MongoDB server, and a separate Flask service that runs the models." },
      { label: "Implementation", text: "KMeans groups districts by location. A short list of places is narrowed to the chosen group, matched by type and ranked by TF-IDF text similarity. Ridge regression models, trained on a small synthetic dataset, estimate the budget split." },
    ],
  ),
  feature(
    "echosphere",
    "The EchoSphere",
    "A news app with accounts, categories and article pages.",
    "A news web app with a full sign-in flow: email or Google, password reset and profile updates.",
    [
      { label: "Solution", text: "Readers browse headlines by category in a three-column layout and sign in to open an article page." },
      { label: "Architecture", text: "A React app with no server of its own. Firebase Auth handles accounts, and the articles and categories are static JSON filtered in the browser." },
      { label: "Implementation", text: "React Router loaders filter 57 static articles by category, a client-side route guard keeps signed-out readers off article pages, and small screens get a sidebar." },
    ],
  ),
];

export const getFeatured = (slug: FeaturedSlug) => {
  const entry = featured.find((item) => item.slug === slug);
  if (!entry) throw new Error(`Unknown featured project "${slug}"`);
  return entry;
};

/** Every project that is not featured, in data.ts order. */
export const moreProjects = projects.filter(
  (project) => !featured.some((entry) => entry.title === project.title),
);
