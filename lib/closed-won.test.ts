import assert from "node:assert/strict";
import test from "node:test";
import { attributionFor } from "../config/attribution.ts";
import { classifyDeal, sourceCoverage, summarize, type AttributionDeal } from "./closed-won.ts";

const config = attributionFor("pq");
const plain = attributionFor("default");

function deal(fields: Record<string, string | null>, contacts: AttributionDeal["contacts"] = [], extra: Partial<AttributionDeal> = {}): AttributionDeal {
  return {
    amount: extra.amount ?? 100,
    pipeline: extra.pipeline ?? "default",
    closed: extra.closed ?? "2026-11-15",
    fields,
    contacts,
  };
}

test("sourced when the primary source is a marketing value", () => {
  const row = deal({ hs_analytics_source: "ORGANIC_SEARCH" }, [{ dates: { first_conversion_date: "2026-01-01" } }]);
  assert.equal(classifyDeal(row, config), "sourced");
});

test("sourced from the first known marketing fallback when the primary source is unknown", () => {
  const row = deal({ hs_analytics_source: "OFFLINE", lead_source__f_pipedrive_: "PQ website form" });
  assert.equal(classifyDeal(row, config), "sourced");
});

test("a blank first fallback keeps checking the next fallback", () => {
  const custom = {
    ...plain,
    sourced: {
      ...plain.sourced,
      fallbackFields: [
        { field: "empty_field", marketingValues: ["pq website form"] },
        { field: "lead_source__f_pipedrive_", marketingValues: ["pq website form"] },
      ],
    },
  };
  const row = deal({ hs_analytics_source: "", lead_source__f_pipedrive_: "pq website form" });
  assert.equal(classifyDeal(row, custom), "sourced");
});

test("influenced when a contact date is before close and the source is not marketing", () => {
  const row = deal(
    { hs_analytics_source: "DIRECT_TRAFFIC" },
    [{ dates: { first_conversion_date: "2026-11-01", hs_email_first_click_date: null } }],
  );
  assert.equal(classifyDeal(row, config), "influenced");
});

test("a contact date on the close date is not earlier", () => {
  const row = deal({ hs_analytics_source: "DIRECT_TRAFFIC" }, [{ dates: { first_conversion_date: "2026-11-15" } }]);
  assert.equal(classifyDeal(row, config), "no_touch");
});

test("unknown when the source stays blank or offline and there is no marketing fallback", () => {
  assert.equal(classifyDeal(deal({ hs_analytics_source: "OFFLINE", lead_source__f_pipedrive_: "" }), plain), "unknown");
  assert.equal(classifyDeal(deal({ hs_analytics_source: null }), plain), "unknown");
});

test("offline with a non-marketing lead and no contact date stays source unknown", () => {
  const row = deal({ hs_analytics_source: "OFFLINE", lead_source__f_pipedrive_: "Incoming email" }, []);
  assert.equal(classifyDeal(row, config), "unknown");
});

test("a known source with no earlier contact date is no marketing touch", () => {
  const row = deal({ hs_analytics_source: "DIRECT_TRAFFIC" }, []);
  assert.equal(classifyDeal(row, config), "no_touch");
});

test("deals with no associated contacts are not influenced", () => {
  const offline = deal({ hs_analytics_source: "OFFLINE" }, []);
  const direct = deal({ hs_analytics_source: "DIRECT_TRAFFIC" }, []);
  assert.equal(classifyDeal(offline, plain), "unknown");
  assert.equal(classifyDeal(direct, plain), "no_touch");
});

test("a non-marketing lead does not turn an offline source into a known touch", () => {
  const row = deal({ hs_analytics_source: "OFFLINE", lead_source__f_pipedrive_: "Service Visit" }, []);
  assert.equal(classifyDeal(row, config), "unknown");
});

test("buckets sum to the closed-won total", () => {
  const rows = [
    deal({ hs_analytics_source: "PAID_SEARCH" }, [], { amount: 10 }),
    deal({ hs_analytics_source: "DIRECT_TRAFFIC" }, [{ dates: { hs_email_first_click_date: "2026-10-01" } }], { amount: 20 }),
    deal({ hs_analytics_source: "" }, [], { amount: 30 }),
    deal({ hs_analytics_source: "DIRECT_TRAFFIC" }, [], { amount: 40 }),
  ];
  const summary = summarize(rows, plain);
  assert.equal(summary.sourced.amount, 10);
  assert.equal(summary.influenced.amount, 20);
  assert.equal(summary.unknown.amount, 30);
  assert.equal(summary.noTouch.amount, 40);
  assert.equal(summary.total.amount, 100);
  assert.equal(summary.total.count, 4);
  assert.equal(summary.sourced.count + summary.influenced.count + summary.unknown.count + summary.noTouch.count, summary.total.count);
});

test("source coverage ignores the unknown bucket", () => {
  const rows = [
    deal({ hs_analytics_source: "ORGANIC_SEARCH" }, [], { amount: 80 }),
    deal({ hs_analytics_source: "" }, [], { amount: 20 }),
  ];
  const summary = summarize(rows, plain);
  assert.equal(sourceCoverage(summary), 0.8);
  assert.equal(sourceCoverage(summarize([], plain)), null);
});

test("a pipeline limit drops deals from other pipelines", () => {
  const limited = { ...plain, closedWon: { usePipelines: ["758093326"] as const } };
  const rows = [
    deal({ hs_analytics_source: "ORGANIC_SEARCH" }, [], { amount: 5, pipeline: "default" }),
    deal({ hs_analytics_source: "ORGANIC_SEARCH" }, [], { amount: 7, pipeline: "758093326" }),
  ];
  assert.equal(summarize(rows, limited).total.amount, 7);
});
