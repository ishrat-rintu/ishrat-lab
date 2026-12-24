/*
 * An illustrative architecture, not a description of any one product. Two hand-set
 * layouts (wide and narrow) share the same parts, connections and flows.
 */
export type Layout = "wide" | "narrow";

export type NodeId =
  | "client"
  | "api"
  | "auth"
  | "realtime"
  | "services"
  | "queue"
  | "workers"
  | "database"
  | "payments"
  | "ai";

type Box = readonly [x: number, y: number, width: number, height: number];

export interface SystemNode {
  id: NodeId;
  name: string;
  about: string;
  wide: Box;
  narrow: Box;
}

export const VIEW: Record<Layout, string> = { wide: "0 0 1000 560", narrow: "0 0 360 590" };

export const NODES: SystemNode[] = [
  {
    id: "client",
    name: "Browser",
    about: "The interface: forms, state and the requests it sends. It never makes the final decision about permissions.",
    wide: [10, 248, 140, 64],
    narrow: [125, 10, 110, 54],
  },
  {
    id: "api",
    name: "API",
    about: "Every request arrives here. It validates input, checks who is asking and routes the work.",
    wide: [220, 248, 140, 64],
    narrow: [125, 110, 110, 54],
  },
  {
    id: "auth",
    name: "Auth",
    about: "Signs people in, issues tokens and reads the role a token carries on each request.",
    wide: [220, 40, 140, 64],
    narrow: [5, 10, 110, 54],
  },
  {
    id: "realtime",
    name: "Real-time",
    about: "Keeps a socket open to each browser and pushes messages as they happen.",
    wide: [220, 456, 140, 64],
    narrow: [245, 10, 110, 54],
  },
  {
    id: "services",
    name: "Services",
    about: "Business rules live here, away from the request handling, so each rule is written once.",
    wide: [440, 248, 140, 64],
    narrow: [125, 220, 110, 54],
  },
  {
    id: "database",
    name: "Database",
    about: "Related records: a user has a role, owns records and makes payments.",
    wide: [600, 400, 300, 140],
    narrow: [65, 440, 230, 140],
  },
  {
    id: "queue",
    name: "Queue",
    about: "Holds work that can wait, so requests can return quickly.",
    wide: [660, 248, 140, 64],
    narrow: [5, 330, 110, 54],
  },
  {
    id: "workers",
    name: "Workers",
    about: "Take jobs from the queue, run them and retry the ones that fail.",
    wide: [850, 248, 140, 64],
    narrow: [245, 330, 110, 54],
  },
  {
    id: "payments",
    name: "Payments",
    about: "A provider takes the card details, so the application never stores them, and reports results by webhook.",
    wide: [660, 40, 140, 64],
    narrow: [5, 110, 110, 54],
  },
  {
    id: "ai",
    name: "AI model",
    about: "A model API called from the server, so its key is never in the browser.",
    wide: [850, 40, 140, 64],
    narrow: [245, 110, 110, 54],
  },
];

export type EdgeId =
  | "client-api"
  | "api-auth"
  | "api-services"
  | "services-database"
  | "services-queue"
  | "queue-workers"
  | "workers-database"
  | "services-payments"
  | "services-ai"
  | "client-payments"
  | "payments-api"
  | "client-realtime"
  | "realtime-services";

/** Paths run from the first part in the id to the second. */
export const EDGES: { id: EdgeId; ends: [NodeId, NodeId]; wide: string; narrow: string }[] = [
  { id: "client-api", ends: ["client", "api"], wide: "M150 280H220", narrow: "M180 64V110" },
  { id: "api-auth", ends: ["api", "auth"], wide: "M290 248V104", narrow: "M140 110V88H60V64" },
  { id: "api-services", ends: ["api", "services"], wide: "M360 280H440", narrow: "M180 164V220" },
  { id: "services-database", ends: ["services", "database"], wide: "M510 312V470H600", narrow: "M180 274V440" },
  { id: "services-queue", ends: ["services", "queue"], wide: "M580 280H660", narrow: "M150 274V300H60V330" },
  { id: "queue-workers", ends: ["queue", "workers"], wide: "M800 280H850", narrow: "M115 357H245" },
  { id: "workers-database", ends: ["workers", "database"], wide: "M920 312V470H900", narrow: "M300 384V510H295" },
  { id: "services-payments", ends: ["services", "payments"], wide: "M510 248V72H660", narrow: "M125 235H60V164" },
  { id: "services-ai", ends: ["services", "ai"], wide: "M540 248V180H920V104", narrow: "M235 235H300V164" },
  { id: "client-payments", ends: ["client", "payments"], wide: "M80 248V14H730V40", narrow: "M125 50H120V124H115" },
  { id: "payments-api", ends: ["payments", "api"], wide: "M700 104V150H330V248", narrow: "M115 148H125" },
  { id: "client-realtime", ends: ["client", "realtime"], wide: "M80 312V488H220", narrow: "M235 37H245" },
  { id: "realtime-services", ends: ["realtime", "services"], wide: "M360 488H470V312", narrow: "M355 37H358V247H235" },
];

/** A connection used by a step; "back" runs it from the second part to the first. */
export interface Hop {
  edge: EdgeId;
  back?: boolean;
}

export interface Step {
  text: string;
  hops: Hop[];
  /** The part that refuses the request, ending the flow. */
  refusedAt?: NodeId;
}

export type Role = "admin" | "manager" | "viewer";
export type FlowId = "sign-in" | "role" | "payment" | "chat" | "job" | "ai";

export const ROLES: { id: Role; name: string }[] = [
  { id: "admin", name: "Admin" },
  { id: "manager", name: "Manager" },
  { id: "viewer", name: "Viewer" },
];

export const FLOWS: { id: FlowId; name: string }[] = [
  { id: "sign-in", name: "Sign in" },
  { id: "role", name: "Role check" },
  { id: "payment", name: "Subscription payment" },
  { id: "chat", name: "Chat message" },
  { id: "job", name: "Background job" },
  { id: "ai", name: "AI request" },
];

const roleSteps = (role: Role): Step[] => {
  const start: Step[] = [
    { text: "A request to change a record arrives with a token.", hops: [{ edge: "client-api" }] },
    { text: `The API verifies the token and reads the role: ${role}.`, hops: [{ edge: "api-auth" }] },
  ];
  if (role === "viewer") {
    return [
      ...start,
      { text: "A viewer may not change records, so the API answers 403 and no data is touched.", hops: [], refusedAt: "api" },
    ];
  }
  return [
    ...start,
    {
      text: role === "admin" ? "An admin may change any record, so the request goes on." : "A manager may change their own team's records, so the request goes on.",
      hops: [{ edge: "api-services" }],
    },
    {
      text: role === "admin" ? "The change is written." : "The query is limited to that team, then the change is written.",
      hops: [{ edge: "services-database" }],
    },
  ];
};

export function stepsFor(flow: FlowId, role: Role): Step[] {
  switch (flow) {
    case "sign-in":
      return [
        { text: "The browser sends the credentials to the API.", hops: [{ edge: "client-api" }] },
        { text: "The auth service checks them.", hops: [{ edge: "api-auth" }] },
        {
          text: "A signed token comes back and travels with every later request.",
          hops: [{ edge: "api-auth", back: true }, { edge: "client-api", back: true }],
        },
      ];
    case "role":
      return roleSteps(role);
    case "payment":
      return [
        { text: "The browser asks to start a subscription.", hops: [{ edge: "client-api" }, { edge: "api-services" }] },
        { text: "The service asks the payment provider to create the payment.", hops: [{ edge: "services-payments" }] },
        { text: "The browser confirms the card directly with the provider.", hops: [{ edge: "client-payments" }] },
        { text: "The provider's webhook, not the browser, confirms the payment.", hops: [{ edge: "payments-api" }] },
        { text: "The subscription is saved and its features unlock.", hops: [{ edge: "api-services" }, { edge: "services-database" }] },
      ];
    case "chat":
      return [
        { text: "The sender already has a socket open to the real-time server.", hops: [{ edge: "client-realtime" }] },
        { text: "The message is checked and saved.", hops: [{ edge: "realtime-services" }, { edge: "services-database" }] },
        {
          text: "It is pushed to the recipient over their own socket.",
          hops: [{ edge: "realtime-services", back: true }, { edge: "client-realtime", back: true }],
        },
      ];
    case "job":
      return [
        {
          text: "A slow task only adds a job to the queue, then the request returns.",
          hops: [{ edge: "client-api" }, { edge: "api-services" }, { edge: "services-queue" }],
        },
        { text: "A worker takes the job when it is free.", hops: [{ edge: "queue-workers" }] },
        { text: "It writes the result. A failed job goes back to be retried.", hops: [{ edge: "workers-database" }] },
      ];
    case "ai":
      return [
        { text: "The API checks who is asking and how often.", hops: [{ edge: "client-api" }, { edge: "api-auth" }] },
        { text: "The service builds the prompt from stored data.", hops: [{ edge: "api-services" }, { edge: "services-database" }] },
        { text: "It calls the model from the server, where the key stays.", hops: [{ edge: "services-ai" }] },
        {
          text: "The answer is checked, saved and returned.",
          hops: [{ edge: "services-ai", back: true }, { edge: "api-services", back: true }, { edge: "client-api", back: true }],
        },
      ];
  }
}
