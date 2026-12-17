// Productive snapshot from raw_productive, pulled December 14, 2026.
// Money is cents on the working budget (attributes.budget = true). Time is minutes.
// Company links were not included in the extract, so Precision Quincy is the projects whose names say PQ.
// Task rows are not in the extract.
// delivered_on is the completed date. end_date (complete by) is empty on every Precision Quincy budget.

export type ProductiveKind = "fixed" | "time" | "none";

export type ProductiveProject = {
  name: string;
  state: "open" | "delivered";
  kind: ProductiveKind;
  completed: string | null;
  due: string | null;
  budgetCents: number;
  invoicedCents: number;
  pendingCents: number;
  workedMinutes: number;
  budgetedMinutes: number;
};

export const productivePulled = "December 14, 2026";

export const productiveProjects: ProductiveProject[] = [
  {
    name: "Roadmap, August–December 2026",
    state: "open",
    kind: "fixed",
    completed: null,
    due: null,
    budgetCents: 9139200,
    invoicedCents: 7204400,
    pendingCents: 1934800,
    workedMinutes: 13956,
    budgetedMinutes: 22044,
  },
  {
    name: "Lead Recovery Plan, November–December 2026",
    state: "open",
    kind: "time",
    completed: null,
    due: null,
    budgetCents: 0,
    invoicedCents: 843500,
    pendingCents: 820750,
    workedMinutes: 4755,
    budgetedMinutes: 0,
  },
  {
    name: "Scoping Project",
    state: "open",
    kind: "none",
    completed: null,
    due: null,
    budgetCents: 0,
    invoicedCents: 0,
    pendingCents: 0,
    workedMinutes: 350,
    budgetedMinutes: 0,
  },
  {
    name: "HubSpot Training And Past Project QA",
    state: "delivered",
    kind: "time",
    completed: "Nov 30, 2026",
    due: null,
    budgetCents: 0,
    invoicedCents: 905450,
    pendingCents: 0,
    workedMinutes: 2587,
    budgetedMinutes: 0,
  },
  {
    name: "Roadmap, May–July 2026",
    state: "delivered",
    kind: "fixed",
    completed: "Oct 21, 2026",
    due: null,
    budgetCents: 5043500,
    invoicedCents: 6565250,
    pendingCents: -1521750,
    workedMinutes: 6906,
    budgetedMinutes: 11820,
  },
  {
    name: "Roadmap, December 2025–April 2026",
    state: "delivered",
    kind: "fixed",
    completed: "Sep 16, 2026",
    due: null,
    budgetCents: 5237725,
    invoicedCents: 5497725,
    pendingCents: -260000,
    workedMinutes: 12506,
    budgetedMinutes: 12075,
  },
  {
    name: "Playbook And Foundational, May–November 2025",
    state: "delivered",
    kind: "none",
    completed: "Jun 3, 2026",
    due: null,
    budgetCents: 0,
    invoicedCents: 0,
    pendingCents: 0,
    workedMinutes: 11452,
    budgetedMinutes: 0,
  },
  {
    name: "Two Additional Website Pages",
    state: "delivered",
    kind: "fixed",
    completed: "May 11, 2026",
    due: null,
    budgetCents: 630000,
    invoicedCents: 630000,
    pendingCents: 0,
    workedMinutes: 1797,
    budgetedMinutes: 3600,
  },
];

export const roadmapQuoteCents = 11174000;

export function openProjects() {
  return productiveProjects.filter((project) => project.state === "open");
}

export function deliveredProjects() {
  return productiveProjects.filter((project) => project.state === "delivered");
}

export function productiveMoney(cents: number) {
  const digits = cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(cents / 100);
}

export function productiveHours(minutes: number) {
  const hours = Math.round((minutes / 60) * 10) / 10;
  return hours.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
