import test from "node:test";
import assert from "node:assert/strict";
import { deriveTenantActor } from "./tenantActor.js";

test("deriveTenantActor maps ECO and (REGIONAL_)ENTERPRISE partner types directly, ignoring tenantType", () => {
  assert.equal(deriveTenantActor("ECO", undefined), "ECO");
  assert.equal(deriveTenantActor("ENTERPRISE", undefined), "ENTERPRISE");
  assert.equal(deriveTenantActor("REGIONAL_ENTERPRISE", "SUB_TENANT"), "ENTERPRISE");
});

test("an ECOSYSTEM_PARTNER or BRAND tenant is MASTER unless it is itself a sub-tenant", () => {
  assert.equal(deriveTenantActor("ECOSYSTEM_PARTNER", "MASTER_TENANT"), "MASTER");
  assert.equal(deriveTenantActor("BRAND", "MASTER_TENANT"), "MASTER");
  assert.equal(deriveTenantActor("ECOSYSTEM_PARTNER", "SUB_TENANT"), "TENANT");
  assert.equal(deriveTenantActor("BRAND", "SUB_TENANT"), "TENANT");
});

test("an unrecognized partner type code resolves to null", () => {
  assert.equal(deriveTenantActor("UNKNOWN", "SUB_TENANT"), null);
  assert.equal(deriveTenantActor(undefined, undefined), null);
});
