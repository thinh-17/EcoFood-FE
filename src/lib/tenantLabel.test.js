import test from "node:test";
import assert from "node:assert/strict";
import { tenantLabel } from "./tenantLabel.js";

test("tenantLabel appends a lowercased, space-separated partner type when one is present", () => {
  assert.equal(tenantLabel({ name: "Acme Co", partnerType: "ECOSYSTEM_PARTNER" }), "Acme Co - ecosystem partner");
});

test("tenantLabel falls back to the bare tenant name when partnerType is absent", () => {
  assert.equal(tenantLabel({ name: "Acme Co" }), "Acme Co");
});
