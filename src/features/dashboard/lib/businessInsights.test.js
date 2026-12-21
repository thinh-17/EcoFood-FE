import test from "node:test";
import assert from "node:assert/strict";
import { initials, changePercent, costRows, targetProgress } from "./businessInsights.js";

test("change is unknown without a previous figure", () => {
  assert.equal(changePercent("10", "0"), null);
  assert.equal(changePercent("150", "100"), 50);
});

test("cost shares add up and are ordered by size", () => {
  const rows = costRows({ ingredient: "30", labor: "70" });
  assert.equal(rows[0].key, "labor");
  assert.equal(rows.reduce((sum, row) => sum + row.share, 0), 100);
});

test("forecast exists only while the period is running", () => {
  const metric = { actual: "46", expected: "100" };
  const quarter = { period: "QUARTERLY", year: 2026, quarter: 4 };
  // 46 of the 92 days of Q4 have passed, so the pace doubles the actual figure.
  assert.equal(targetProgress(metric, quarter, new Date("2026-11-15T05:00:00Z")).forecast, 92);
  assert.equal(targetProgress(metric, quarter, new Date("2027-01-15T05:00:00Z")).forecast, null);
  assert.equal(targetProgress({ actual: "1", expected: null }, quarter), null);
});

test("initials use the words that tell stores apart", () => {
  assert.equal(initials("Kdrink Coffee Ben Thanh"), "BT");
  assert.equal(initials(" latte "), "L");
  assert.equal(initials(undefined), "");
});
