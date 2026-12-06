import test from "node:test";
import assert from "node:assert/strict";
import { canAccessManager } from "./dashboardAccess.js";

test("canAccessManager matches any role ending in _admin or _dashboard_manager, case-insensitively", () => {
  assert.equal(canAccessManager(["TENANT_ADMIN"]), true);
  assert.equal(canAccessManager(["tenant_dashboard_manager"]), true);
  assert.equal(canAccessManager(["CUSTOMER"]), false);
});

test("canAccessManager returns false for an empty or non-string role list", () => {
  assert.equal(canAccessManager([]), false);
  assert.equal(canAccessManager([42, null]), false);
  assert.equal(canAccessManager(), false);
});
