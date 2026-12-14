export type AttributionConfig = {
  closedWon: { usePipelines: "all" | readonly string[] };
  sourced: {
    field: string;
    marketingValues: readonly string[];
    unknownValues: readonly (string | null)[];
    fallbackFields: readonly { field: string; marketingValues: readonly string[] }[];
  };
  influenced: { contactDateFields: readonly string[] };
  minClosedWonDeals: number;
};

const base: AttributionConfig = {
  closedWon: { usePipelines: "all" },
  sourced: {
    field: "hs_analytics_source",
    marketingValues: ["ORGANIC_SEARCH", "PAID_SEARCH", "PAID_SOCIAL", "SOCIAL_MEDIA", "EMAIL_MARKETING", "AI_REFERRALS", "REFERRALS"],
    unknownValues: [null, "", "OFFLINE"],
    fallbackFields: [],
  },
  influenced: {
    contactDateFields: ["first_conversion_date", "hs_email_first_click_date"],
  },
  minClosedWonDeals: 10,
};

const overrides: Record<string, { sourced?: Partial<AttributionConfig["sourced"]> }> = {
  pq: {
    sourced: {
      fallbackFields: [{ field: "lead_source__f_pipedrive_", marketingValues: ["pq website form"] }],
    },
  },
};

export function attributionFor(clientId: string): AttributionConfig {
  const extra = overrides[clientId];
  if (!extra) return base;
  return {
    ...base,
    sourced: { ...base.sourced, ...extra.sourced },
  };
}

const fieldNames: Record<string, string> = {
  hs_analytics_source: "original source",
  lead_source__f_pipedrive_: "Pipedrive lead source",
  first_conversion_date: "first conversion date",
  hs_email_first_click_date: "first email click",
};

const valueNames: Record<string, string> = {
  ORGANIC_SEARCH: "Organic Search",
  PAID_SEARCH: "Paid Search",
  PAID_SOCIAL: "Paid Social",
  SOCIAL_MEDIA: "Social",
  EMAIL_MARKETING: "Email",
  AI_REFERRALS: "AI Referrals",
  REFERRALS: "Referrals",
  OFFLINE: "Offline",
  DIRECT_TRAFFIC: "Direct",
  "pq website form": "PQ Website Form",
};

function readableField(field: string) {
  return fieldNames[field] ?? field.replaceAll("_", " ");
}

function readableValue(value: string) {
  return valueNames[value.toLowerCase()] ?? valueNames[value] ?? value;
}

function joinOr(items: string[]) {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, or ${items[items.length - 1]}`;
}

function unknownPhrase(values: readonly (string | null)[]) {
  const parts: string[] = [];
  if (values.some((value) => value == null || value === "")) parts.push("missing", "blank");
  for (const value of values) {
    if (value) parts.push(readableValue(value));
  }
  return joinOr(parts);
}

export function attributionRulesText(config: AttributionConfig) {
  const pipelines = config.closedWon.usePipelines === "all"
    ? "Closed-won includes every pipeline."
    : `Closed-won includes ${joinOr([...config.closedWon.usePipelines])}.`;
  const sourced = `A deal is marketing-sourced when its ${readableField(config.sourced.field)} is ${joinOr(config.sourced.marketingValues.map(readableValue))}.`;
  const fallbacks = config.sourced.fallbackFields.map((fallback) => `If that source is ${unknownPhrase(config.sourced.unknownValues)}, ${joinOr(fallback.marketingValues.map(readableValue))} on the ${readableField(fallback.field)} counts as marketing-sourced.`);
  const influenced = `A deal that is not marketing-sourced is marketing-influenced when any contact has a ${joinOr(config.influenced.contactDateFields.map(readableField))} before the close date. The marketing-influenced total includes marketing-sourced deals.`;
  const unknown = `A deal is source unknown when the source is still ${unknownPhrase(config.sourced.unknownValues)} after those checks.`;
  const rest = "Every other closed-won deal has no marketing touch.";
  const minimum = `Month-over-month comparisons wait until the period has at least ${config.minClosedWonDeals} closed-won deals.`;
  return [pipelines, sourced, ...fallbacks, influenced, unknown, rest, minimum].join(" ");
}
