export const platformGroups = [
  {
    id: "crm",
    label: "CRM & Commerce",
    platforms: [
      { id: "hubspot", label: "HubSpot" },
      { id: "shopify", label: "Shopify" },
      { id: "woocommerce", label: "WooCommerce" },
    ],
  },
  {
    id: "web",
    label: "Web & UX",
    platforms: [
      { id: "ga4", label: "GA4" },
      { id: "lucky-orange", label: "Lucky Orange" },
    ],
  },
  {
    id: "seo",
    label: "SEO & Search",
    platforms: [
      { id: "search-console", label: "Google Search Console" },
      { id: "screaming-frog", label: "Screaming Frog" },
      { id: "semrush", label: "Semrush" },
    ],
  },
  {
    id: "paid",
    label: "Paid Media",
    platforms: [
      { id: "google-ads", label: "Google Ads" },
      { id: "bing-ads", label: "Bing Ads" },
      { id: "youtube-ads", label: "YouTube Ads" },
      { id: "linkedin-ads", label: "LinkedIn Ads" },
      { id: "nrich", label: "N.Rich (ABM)" },
      { id: "quora", label: "Quora" },
    ],
  },
  {
    id: "social",
    label: "Social & Podcasts",
    platforms: [
      { id: "youtube-social", label: "YouTube (socials)" },
      { id: "facebook", label: "Facebook" },
      { id: "linkedin-social", label: "LinkedIn (socials)" },
      { id: "reddit", label: "Reddit" },
      { id: "instagram", label: "Instagram" },
      { id: "apple-podcasts", label: "Apple (podcasts)" },
    ],
  },
  {
    id: "audience",
    label: "Audience & Internal",
    platforms: [
      { id: "llm-tool", label: "LLM tool (built in-house)" },
      { id: "projections", label: "Projections sheet" },
      { id: "sparktoro", label: "SparkToro" },
    ],
  },
] as const;

export type PlatformId = (typeof platformGroups)[number]["platforms"][number]["id"];
export type PlatformGroupId = (typeof platformGroups)[number]["id"];
export type PlatformOther = { group: PlatformGroupId; text: string };

export type ClientPerson = { name: string; email: string; phone: string };

export type StoredClient = {
  id: string;
  name: string;
  people: ClientPerson[];
  platforms: string[];
  others: PlatformOther[];
  standIn: boolean;
  known: boolean;
  recorded: boolean;
};

const platformIds = new Set<string>(platformGroups.flatMap((group) => group.platforms.map((item) => item.id)));
const groupIds = new Set<string>(platformGroups.map((group) => group.id));

export function knownPlatform(id: string): id is PlatformId {
  return platformIds.has(id);
}

export function knownGroup(id: string): id is PlatformGroupId {
  return groupIds.has(id);
}

export function readPlatformOthers(formData: FormData): { error: string; others: PlatformOther[] } {
  const selected = new Set(formData.getAll("other").map((item) => String(item)));
  const others: PlatformOther[] = [];
  for (const group of platformGroups) {
    if (!selected.has(group.id)) continue;
    const text = String(formData.get(`other-${group.id}`) ?? "").replace(/\s+/g, " ").trim().slice(0, 240);
    if (!text) return { error: `Name the other platforms in ${group.label}.`, others: [] };
    others.push({ group: group.id, text });
  }
  return { error: "", others };
}

export function platformLabel(id: string) {
  for (const group of platformGroups) {
    const match = group.platforms.find((item) => item.id === id);
    if (match) return match.label;
  }
  return id;
}
