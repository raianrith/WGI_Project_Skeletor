export type InsightPlatformId = "google" | "microsoft" | "linkedin";

export type InsightPlatform = {
  id: InsightPlatformId;
  label: string;
  cost: number;
  conversions: number;
  contacts: number;
  contactsWithDeal: number;
};

export type InsightCampaign = {
  platform: InsightPlatformId;
  name: string;
  spend: number;
  conversions: number;
};

export type InsightFocus = {
  platforms: InsightPlatformId[];
  campaigns: { platform: InsightPlatformId; name: string }[];
};

export type PaidInsight = {
  id: "cheaper" | "costPerDeal" | "quality" | "waste";
  text: string;
  focus: InsightFocus;
};

const MIN_CONTACTS = 50;
const MIN_WASTE_SPEND = 200;

const MIN_DEAL_RATIO = 1.5;

export function paidInsights(platforms: InsightPlatform[], campaigns: InsightCampaign[]): PaidInsight[] {
  const cheaper = cheaperPlatform(platforms);
  const dealCost = costPerDeal(platforms);
  const quality = leadQuality(platforms);
  const waste = wastedSpend(campaigns);
  const found: PaidInsight[] = [];
  const conflict = cheaper && dealCost && cheaper.platform !== dealCost.platform;
  if (cheaper && !conflict) found.push({ id: "cheaper", text: cheaper.text, focus: { platforms: [cheaper.id], campaigns: [] } });
  if (dealCost) found.push({ id: "costPerDeal", text: dealCost.text, focus: { platforms: [dealCost.id], campaigns: [] } });
  else if (quality) found.push({ id: "quality", text: quality.text, focus: { platforms: [quality.id], campaigns: [] } });
  if (waste) found.push({ id: "waste", text: waste.text, focus: { platforms: [], campaigns: waste.campaigns } });
  return found.slice(0, 3);
}

function cheaperPlatform(platforms: InsightPlatform[]) {
  const priced = platforms
    .filter((item) => item.cost > 0 && item.conversions > 0)
    .map((item) => ({ ...item, each: item.cost / item.conversions, name: shortName(item.label) }));
  if (priced.length < 2) return null;
  const cheap = priced.reduce((best, item) => (item.each < best.each ? item : best));
  const dear = priced.reduce((best, item) => (item.each > best.each ? item : best));
  if (cheap.label === dear.label || dear.each <= cheap.each) return null;
  const less = Math.round((1 - cheap.each / dear.each) * 100);
  if (less < 1) return null;
  return {
    id: cheap.id,
    platform: cheap.name,
    text: `${cheap.name} conversions cost ${less}% less than ${dear.name} (${dollars(cheap.each)} vs ${dollars(dear.each)}).`,
  };
}

function costPerDeal(platforms: InsightPlatform[]) {
  const priced = platforms
    .filter((item) => item.cost > 0 && item.contactsWithDeal > 0)
    .map((item) => ({ ...item, each: item.cost / item.contactsWithDeal, name: shortName(item.label) }));
  if (priced.length < 2) return null;
  const cheap = priced.reduce((best, item) => (item.each < best.each ? item : best));
  const dear = priced.reduce((best, item) => (item.each > best.each ? item : best));
  if (cheap.label === dear.label || dear.each <= cheap.each) return null;
  const less = Math.round((1 - cheap.each / dear.each) * 100);
  if (less < 1) return null;
  return {
    id: cheap.id,
    platform: cheap.name,
    text: `${cheap.name} costs ${less}% less per contact who reaches a deal (${dollars(cheap.each)} vs ${dollars(dear.each)}).`,
  };
}

function leadQuality(platforms: InsightPlatform[]): { id: InsightPlatformId; text: string } | null {
  const rated = platforms
    .filter((item) => item.contacts >= MIN_CONTACTS)
    .map((item) => ({ ...item, rate: item.contactsWithDeal / item.contacts }));
  if (rated.length < 2) return null;
  const better = rated.reduce((best, item) => (item.rate > best.rate ? item : best));
  const worse = rated.reduce((best, item) => (item.rate < best.rate ? item : best));
  if (better.label === worse.label || worse.rate <= 0 || better.rate <= worse.rate) return null;
  const times = better.rate / worse.rate;
  if (times < MIN_DEAL_RATIO) return null;
  return {
    id: better.id,
    text: `${shortName(better.label)} contacts are ${timesLabel(times)} more likely to reach a deal (${percent(better.rate)} vs ${percent(worse.rate)}).`,
  };
}

function wastedSpend(campaigns: InsightCampaign[]): { text: string; campaigns: InsightFocus["campaigns"] } | null {
  const total = campaigns.reduce((sum, item) => sum + item.spend, 0);
  const quiet = campaigns.filter((item) => item.spend >= MIN_WASTE_SPEND && item.conversions === 0);
  if (!quiet.length || total <= 0) return null;
  const spend = quiet.reduce((sum, item) => sum + item.spend, 0);
  const share = Math.round((spend / total) * 100);
  const noun = quiet.length === 1 ? "campaign" : "campaigns";
  return {
    text: `${dollars(spend)} (${share}% of spend) went to ${quiet.length} ${noun} with no conversions.`,
    campaigns: quiet.map((item) => ({ platform: item.platform, name: item.name })),
  };
}

function dollars(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.round(value));
}

function percent(rate: number) {
  return `${(rate * 100).toFixed(1)}%`;
}

function shortName(label: string) {
  return label.replace(/ Ads$/, "").replace(/ Advertising$/, "");
}

function timesLabel(times: number) {
  const tenths = Math.round(times * 10) / 10;
  const text = Number.isInteger(tenths) ? String(tenths) : tenths.toFixed(1);
  return `${text}×`;
}
