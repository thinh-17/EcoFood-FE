import test from "node:test";
import assert from "node:assert/strict";
import { invoiceDate } from "./invoiceDashboard.js";

test("invoiceDate falls back to an em dash for a missing or unparseable value", () => {
  assert.equal(invoiceDate(null), "—");
  assert.equal(invoiceDate(undefined), "—");
  assert.equal(invoiceDate(""), "—");
  assert.equal(invoiceDate("not-a-date"), "—");
});

test("invoiceDate formats a valid date using the vi-VN locale", () => {
  const value = "2026-01-15T10:00:00Z";
  assert.equal(invoiceDate(value), new Date(value).toLocaleString("vi-VN"));
});
