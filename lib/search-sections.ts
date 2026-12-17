export const searchSections = [
  { id: "google-reach", title: "Google Search Reach" },
  { id: "google-rankings", title: "Google Rankings" },
  { id: "google-pages", title: "Top Pages From Google" },
  { id: "other-search", title: "Other Search Engines" },
  { id: "organic-deals", title: "Deals From Organic Search" },
  { id: "ai-visits", title: "AI Assistant Visits" },
  { id: "ai-deals", title: "Leads And Deals From AI" },
] as const;

export type SearchSectionId = (typeof searchSections)[number]["id"];
