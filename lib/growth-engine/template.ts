import type { Capability, Chapter, Criteria, Level } from "./types";

// The attached prototype JPEG is too compressed to recover the original cell
// sentences. These criteria follow the capability names and 1–5 ladder visible
// on that page. Editing them here is the shared template for every client.

function lines(a: string, b: string, c: string, d: string, e: string): Criteria {
  return { 1: a, 2: b, 3: c, 4: d, 5: e };
}

function capability(id: string, chapterId: string, name: string, order: number, criteria: Criteria): Capability {
  return { id, chapterId, name, order, criteria };
}

export const chapters: Chapter[] = [
  { id: "search", name: "Search Visibility", order: 1, description: "Organic demand the client can earn and measure." },
  { id: "paid", name: "Paid Demand Capture", order: 2, description: "Paid programs that capture demand already in market." },
  { id: "leads", name: "Lead Conversion & Nurturing", order: 3, description: "How inquiries become sales-ready conversations." },
  { id: "sales", name: "Sales Enablement", order: 4, description: "What sales uses to move a qualified conversation." },
  { id: "outbound", name: "Outbound & Target Account", order: 5, description: "Named accounts the team chooses to pursue." },
  { id: "website", name: "Website", order: 6, description: "The site as the system that converts attention." },
  { id: "revenue", name: "Track 3: Revenue Operations", order: 7, description: "How marketing and sales run one revenue process." },
];

export const capabilities: Capability[] = [
  capability("search-tech", "search", "Technical foundation", 1, lines(
    "Important pages can be crawled and return a successful response.",
    "Search Console is connected and index coverage is reviewed.",
    "Templates are indexable, canonical, and free of blocking errors.",
    "Technical issues are triaged on a schedule and fixed before they spread.",
    "The site stays technically healthy as templates and content change.",
  )),
  capability("search-keywords", "search", "Keyword and topic strategy", 2, lines(
    "A short list of terms exists, mostly from what the team already says.",
    "Priority topics are chosen from search demand, not only internal language.",
    "Topics map to pages, and the map is reviewed when offers change.",
    "The topic set covers the buying journey and is tied to pipeline themes.",
    "Topic investment shifts with demand, win rate, and content gaps.",
  )),
  capability("search-coverage", "search", "Query coverage", 3, lines(
    "A few pages rank for the brand and little else.",
    "Non-brand queries are tracked for the priority topics.",
    "Priority queries have a page, and coverage gaps are listed.",
    "Coverage is expanded on purpose, with briefs tied to missing queries.",
    "Query coverage is managed as a portfolio against the topic map.",
  )),
  capability("search-third", "search", "Third-party presence", 4, lines(
    "The brand appears where partners or directories already listed it.",
    "Priority directories and review sites are claimed.",
    "Third-party profiles match the site’s offer and are kept current.",
    "Mentions and reviews are part of the search plan, not leftovers.",
    "Third-party presence is measured alongside owned search.",
  )),
  capability("search-roles", "search", "Ownership and client roles", 5, lines(
    "No one owns search beyond the agency’s monthly note.",
    "A client owner is named for access, approvals, and questions.",
    "Roles cover content, technical fixes, and what sales hears from search.",
    "The client and Weidert review owners when the work changes.",
    "Ownership is stable enough that search does not stall on one person.",
  )),
  capability("paid-structure", "paid", "Campaign structure and governance", 1, lines(
    "Campaigns exist, with mixed intent inside the same campaign.",
    "Search, audience, and brand efforts are separated.",
    "Structure matches offers, and changes follow a written rule.",
    "Budgets move by intent, and naming makes reporting possible.",
    "Governance keeps structure intact as new campaigns are added.",
  )),
  capability("paid-targeting", "paid", "Keyword and audience targeting", 2, lines(
    "Targeting is a broad keyword or audience list.",
    "Negatives and exclusions remove the obvious waste.",
    "Keywords and audiences match the offers they send people to.",
    "Targets are split by intent, and queries are reviewed on a cadence.",
    "Targeting is tuned from conversion quality, not click volume.",
  )),
  capability("paid-landing", "paid", "Landing pages and conversion path", 3, lines(
    "Paid traffic lands on a general page.",
    "Priority campaigns have a page that matches the ad.",
    "The path from click to form is short and the offer is specific.",
    "Landing pages are tested, and weak paths are replaced.",
    "Every major paid theme has a page built for that conversion.",
  )),
  capability("paid-creative", "paid", "Creative and offer testing", 4, lines(
    "One ad and one offer run until someone rewrites them.",
    "A second message exists, but tests are informal.",
    "Tests have a hypothesis, a winner rule, and a recorded result.",
    "Offers and creative rotate on a cadence tied to the campaign goal.",
    "Testing is continuous, and losers are retired instead of left on.",
  )),
  capability("paid-measure", "paid", "Measurement and reporting", 5, lines(
    "Spend and clicks are the report.",
    "Conversions are tracked, even if the definition is rough.",
    "Paid reporting ties spend to leads and the pages that produced them.",
    "The read separates brand, capture, and waste.",
    "Reporting changes budget decisions, not only the slide.",
  )),
  capability("leads-capture", "leads", "Lead capture and routing", 1, lines(
    "Forms arrive in a shared inbox.",
    "New leads land in the CRM with a source.",
    "Routing rules send the right leads to the right person.",
    "Speed-to-lead is watched, and missed routes get fixed.",
    "Capture and routing are reliable enough that sales trusts the queue.",
  )),
  capability("leads-nurture", "leads", "Nurture programs", 2, lines(
    "Follow-up is manual, if it happens.",
    "One email sequence exists for a single offer.",
    "Nurture covers the main not-yet-ready segments.",
    "Programs are maintained, and sales knows what the buyer already received.",
    "Nurture is tied to stage, and content changes when the offer changes.",
  )),
  capability("leads-score", "leads", "Scoring and qualification", 3, lines(
    "Every inquiry is treated as equal.",
    "A rough fit check exists, mostly in someone’s head.",
    "Score or tier is visible on the lead before sales works it.",
    "Sales and marketing agree on what qualified means.",
    "Qualification is reviewed against wins and losses.",
  )),
  capability("leads-handoff", "leads", "Sales handoff", 4, lines(
    "Sales hears about leads when someone remembers to forward them.",
    "A handoff checklist exists but is not always used.",
    "Every qualified lead has context, owner, and a next step.",
    "Rejected leads come back with a reason.",
    "Handoff quality is reviewed, and the reasons change the upstream work.",
  )),
  capability("leads-measure", "leads", "Measurement and reporting", 5, lines(
    "Lead count is the only number.",
    "Source and outcome are both on the report.",
    "The team can see capture, nurture, and handoff in one read.",
    "Reporting shows where leads stall.",
    "The numbers decide which conversion work comes next.",
  )),
  capability("sales-library", "sales", "Sales content library", 1, lines(
    "Sellers keep their own files.",
    "A shared folder exists, and some of it is current.",
    "Core decks, one-pagers, and case stories live in one place.",
    "The library is owned, dated, and missing pieces are requested.",
    "Sellers use the library because it matches how they actually sell.",
  )),
  capability("sales-talk", "sales", "Talk tracks and objection handling", 2, lines(
    "Talk tracks live with the most experienced seller.",
    "A written track exists for the main offer.",
    "Common objections have an agreed answer.",
    "Tracks are practiced, and new objections get added.",
    "Talk tracks stay aligned with the pages and ads buyers already saw.",
  )),
  capability("sales-proposal", "sales", "Proposal and quote support", 3, lines(
    "Every proposal is rewritten from scratch.",
    "A template exists for the common quote.",
    "Proposals pull from approved proof, scope, and pricing language.",
    "Quote cycle time is visible, and stuck proposals get help.",
    "Proposal quality is consistent across the sales team.",
  )),
  capability("sales-crm", "sales", "CRM usage by sales", 4, lines(
    "The CRM is where marketing looks, not where sales works.",
    "Some opportunities are in the CRM after the fact.",
    "Open opportunities have a stage, amount, and next step.",
    "Sales updates the CRM as the work happens.",
    "Forecast and coaching both rely on the CRM, so it stays current.",
  )),
  capability("sales-measure", "sales", "Measurement and reporting", 5, lines(
    "Enablement is judged by whether sales liked the last deck.",
    "Usage of the library or CRM is glanced at.",
    "The report shows which tools sellers actually use.",
    "Enablement work is tied to stage conversion or cycle time.",
    "Sales and marketing pick the next asset from that evidence.",
  )),
  capability("outbound-icp", "outbound", "ICP and account selection", 1, lines(
    "The list is whoever sales already knows.",
    "A written ICP exists, and the list mostly matches it.",
    "Named accounts are chosen against the ICP and a reason.",
    "The account list is refreshed, and poor-fit names come off.",
    "Account selection is tied to where the company can win.",
  )),
  capability("outbound-data", "outbound", "Contact data", 2, lines(
    "Contacts are personal spreadsheets.",
    "A shared list exists, with uneven titles and emails.",
    "Priority accounts have the right buying roles and a usable email.",
    "Data is checked before a sequence starts, and bounces are removed.",
    "Contact data is maintained as part of the account, not a one-time pull.",
  )),
  capability("outbound-sequence", "outbound", "Sequence design", 3, lines(
    "Outreach is one-off email.",
    "A single sequence exists for every account.",
    "Sequences differ by offer, and each step has a job.",
    "Replies change the next step, and dead sequences stop.",
    "Sequence design is reviewed against meetings, not open rate alone.",
  )),
  capability("outbound-personal", "outbound", "Personalization", 4, lines(
    "Messages are the same text with a name swapped in.",
    "The first line mentions the account.",
    "Personalization uses a real observation, not a mail-merge field.",
    "The team has a standard for what counts as specific enough.",
    "Personalization scales because the research step is part of the workflow.",
  )),
  capability("outbound-measure", "outbound", "Measurement and reporting", 5, lines(
    "Activity is the report: emails sent.",
    "Replies are counted.",
    "Meetings and opportunities from outbound are visible.",
    "The read shows which accounts and sequences produce conversations.",
    "Reporting decides which accounts stay on the list.",
  )),
  capability("web-ia", "website", "Information architecture", 1, lines(
    "The navigation matches the org chart more than the buyer’s questions.",
    "Main offers can be found without the search box.",
    "The structure groups pages by job to be done, and labels are plain.",
    "New pages have a home in the structure before they are published.",
    "Architecture is reviewed when offers or audiences change.",
  )),
  capability("web-paths", "website", "Conversion paths", 2, lines(
    "Contact us is the only path.",
    "Priority pages have a next step that matches the page.",
    "Paths are distinct for early research and for ready-to-talk visitors.",
    "Drop-off on those paths is reviewed.",
    "Paths are redesigned when the offer or the proof changes.",
  )),
  capability("web-speed", "website", "Page speed and technical health", 3, lines(
    "Speed is noticed when someone complains.",
    "Key templates have been checked, and the worst issues are listed.",
    "Priority templates meet an agreed speed bar on mobile.",
    "Health checks run on a cadence, including index and error pages.",
    "New templates are held to the same bar before launch.",
  )),
  capability("web-proof", "website", "Content and proof", 4, lines(
    "Pages describe the company.",
    "Priority pages name the offer and who it is for.",
    "Proof — work, numbers, or a customer’s words — sits on the pages that sell.",
    "Content is updated when the offer, the plant, or the proof changes.",
    "The site is the source sales and paid both point to, because it is current.",
  )),
  capability("web-measure", "website", "Measurement and reporting", 5, lines(
    "A traffic number is reported.",
    "Key pages and the contact path are tracked.",
    "The report shows which templates help a visitor take the next step.",
    "Website reads are shared with the people who own the pages.",
    "Measurement decides what on the site gets rebuilt next.",
  )),
  capability("rev-pipeline", "revenue", "Pipeline definitions", 1, lines(
    "Stages mean different things to different sellers.",
    "Stage names exist, and a few are defined.",
    "Every stage has an entry and exit rule the team can repeat.",
    "Definitions are used in reviews, not only written down.",
    "Stage definitions stay stable, and changes are deliberate.",
  )),
  capability("rev-forecast", "revenue", "Forecasting", 2, lines(
    "The forecast is a verbal estimate.",
    "A forecast number is pulled from the CRM.",
    "Forecast categories match the stage rules.",
    "The forecast is reviewed on a cadence, and slips are explained.",
    "Forecast accuracy is looked at after the period closes.",
  )),
  capability("rev-handoff", "revenue", "Marketing and sales handoff", 3, lines(
    "Marketing and sales compare notes when a deal is already late.",
    "There is a meeting, but no shared definition of a good lead.",
    "Handoff includes source, context, and what marketing already said.",
    "Both sides review rejected and stalled leads.",
    "The handoff changes targeting and content, not only the argument.",
  )),
  capability("rev-cadence", "revenue", "Reporting cadence", 4, lines(
    "Reports go out when someone asks.",
    "A monthly packet exists.",
    "The same scorecard is reviewed on a set cadence.",
    "Owners leave the review with a decision, not only a chart.",
    "The cadence survives busy months because the scorecard is small.",
  )),
  capability("rev-hygiene", "revenue", "Data hygiene", 5, lines(
    "Records are cleaned up before a big meeting.",
    "Required fields are known, and many are still empty.",
    "Open records have owner, stage, amount, and a next step.",
    "Duplicates and stale records are cleared on a cadence.",
    "People trust the CRM enough to run the forecast from it.",
  )),
];

export function chapterById(id: string) {
  return chapters.find((chapter) => chapter.id === id);
}

export function capabilityById(id: string) {
  return capabilities.find((capability) => capability.id === id);
}

export function capabilitiesIn(chapterId: string) {
  return capabilities.filter((capability) => capability.chapterId === chapterId).sort((left, right) => left.order - right.order);
}

export function withCriteria(overrides: Record<string, Criteria> | undefined) {
  if (!overrides) return capabilities;
  return capabilities.map((capability) => {
    const next = overrides[capability.id];
    if (!next) return capability;
    const criteria = { ...capability.criteria };
    for (const level of [1, 2, 3, 4, 5] as Level[]) {
      const text = next[level];
      if (typeof text === "string" && text.trim()) criteria[level] = text.trim();
    }
    return { ...capability, criteria };
  });
}
