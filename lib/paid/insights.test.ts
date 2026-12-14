import assert from "node:assert/strict";
import test from "node:test";
import { paidInsights } from "./insights.ts";

const novemberPlatforms = [
  { label: "Google Ads", cost: 4861.63, conversions: 27, contacts: 427, contactsWithDeal: 15 },
  { label: "Microsoft Advertising", cost: 2901.56, conversions: 50, contacts: 831, contactsWithDeal: 16 },
];

const novemberCampaigns = [
  { spend: 2314.36, conversions: 14 },
  { spend: 1142.35, conversions: 0 },
  { spend: 619.47, conversions: 7 },
  { spend: 508.02, conversions: 2 },
  { spend: 277.43, conversions: 4 },
  { spend: 0, conversions: 0 },
  { spend: 1384.43, conversions: 12 },
  { spend: 552.72, conversions: 14 },
  { spend: 433.37, conversions: 16 },
  { spend: 279.36, conversions: 8 },
  { spend: 251.68, conversions: 0 },
  { spend: 0, conversions: 0 },
];

test("November synced totals produce the cheaper-platform and waste findings", () => {
  const insights = paidInsights(novemberPlatforms, novemberCampaigns);
  assert.deepEqual(
    insights.map((item) => item.text),
    [
      "Microsoft conversions cost 68% less than Google ($58 vs $180).",
      "Microsoft costs 44% less per contact who reaches a deal ($181 vs $324).",
      "$1,394 (18% of spend) went to 2 campaigns with no conversions.",
    ],
  );
});

test("a 1.4× deal rate stays hidden, and a conflicting cheaper-platform line yields to cost per deal", () => {
  const insights = paidInsights(
    [
      { label: "Google Ads", cost: 100, conversions: 2, contacts: 158, contactsWithDeal: 11 },
      { label: "Microsoft Advertising", cost: 80, conversions: 2, contacts: 375, contactsWithDeal: 5 },
    ],
    [],
  );
  assert.deepEqual(
    insights.map((item) => item.text),
    ["Google costs 43% less per contact who reaches a deal ($9 vs $16)."],
  );
});

test("deal rate shows when it is at least 1.5× and cost per deal does not apply", () => {
  const insights = paidInsights(
    [
      { label: "Google Ads", cost: 0, conversions: 0, contacts: 158, contactsWithDeal: 11 },
      { label: "Microsoft Advertising", cost: 0, conversions: 0, contacts: 375, contactsWithDeal: 5 },
    ],
    [],
  );
  assert.equal(insights[0]?.text, "Google contacts are 5.2× more likely to reach a deal (7.0% vs 1.3%).");
});

test("insights stay hidden until their thresholds are met", () => {
  const insights = paidInsights(
    [
      { label: "Google Ads", cost: 400, conversions: 4, contacts: 40, contactsWithDeal: 4 },
      { label: "Microsoft Advertising", cost: 0, conversions: 0, contacts: 10, contactsWithDeal: 0 },
    ],
    [{ spend: 180, conversions: 0 }, { spend: 50, conversions: 2 }],
  );
  assert.deepEqual(insights, []);
});
