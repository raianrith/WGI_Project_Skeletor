import { attributionFor } from "@/config/attribution";
import { sourceCoverage, summarize, type AttributionDeal } from "@/lib/closed-won";
import { pipelineChoices, pipelineDeals, type PipelineDeal } from "@/lib/pipeline";

const books: Record<string, PipelineDeal[]> = { pq: pipelineDeals };

export function toAttributionDeal(deal: PipelineDeal): AttributionDeal {
  return {
    amount: deal.amount,
    pipeline: deal.pipeline,
    closed: deal.closed,
    fields: {
      hs_analytics_source: deal.source ?? "",
      lead_source__f_pipedrive_: deal.lead ?? "",
    },
    contacts: [],
  };
}

const sourceOrder = ["PAID_SEARCH", "ORGANIC_SEARCH", "DIRECT_TRAFFIC", "REFERRALS", "AI_REFERRALS", "OFFLINE", ""];

export function clientSourceValues(clientId: string) {
  const values = [...new Set((books[clientId] ?? []).map((deal) => (deal.source ?? "").trim()))];
  return values.sort((left, right) => {
    const leftOrder = sourceOrder.indexOf(left);
    const rightOrder = sourceOrder.indexOf(right);
    return (leftOrder < 0 ? sourceOrder.length : leftOrder) - (rightOrder < 0 ? sourceOrder.length : rightOrder);
  });
}

export function clientPipelineChoices(clientId: string) {
  const present = new Set((books[clientId] ?? []).map((deal) => deal.pipeline));
  return pipelineChoices.filter((item) => item.id !== "all" && present.has(item.id));
}

export function closedDealsForClient(clientId: string) {
  return (books[clientId] ?? []).filter((deal) => deal.status === "won").map(toAttributionDeal);
}

export function clientSourceCoverage(clientId: string) {
  const config = attributionFor(clientId);
  return sourceCoverage(summarize(closedDealsForClient(clientId), config));
}
