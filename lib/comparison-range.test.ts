import assert from "node:assert/strict";
import test from "node:test";
import { getComparisonRange } from "./comparison-range.ts";

test("a partial month compares to the same days of the previous month", () => {
  const range = getComparisonRange(
    { id: "2026-12", label: "Dec 1–11 (partial)", from: "2026-12-01", to: "2026-12-11" },
    "month",
  );
  assert.equal(range.from, "2026-11-01");
  assert.equal(range.to, "2026-11-11");
});

test("a full month compares to the full previous month", () => {
  const range = getComparisonRange(
    { id: "2026-11", label: "November 2026", from: "2026-11-01", to: "2026-11-30" },
    "month",
  );
  assert.equal(range.from, "2026-10-01");
  assert.equal(range.to, "2026-10-31");
});
