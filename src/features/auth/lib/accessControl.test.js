import test from "node:test";
import assert from "node:assert/strict";
import {
  parseRole,
  getActor,
  canSeePartnerTab,
  canSeeTenantOnboarding,
  canSeeUsersTab,
  canSeeDataAccessRulesSubTab,
  canSeeRolesAndPermissionsSubTabs,
} from "./accessControl.js";

test("parseRole splits an Actor_Section code, and returns null for a code with no matching actor", () => {
  assert.deepEqual(parseRole("ECO_ADMIN"), { actor: "ECO", section: "ADMIN" });
  assert.deepEqual(parseRole("TENANT_PARTNERSHIP_MANAGER"), { actor: "TENANT", section: "PARTNERSHIP_MANAGER" });
  assert.equal(parseRole("CUSTOMER"), null);
});

test("getActor returns the first parseable role's actor, or null with no roles at all", () => {
  assert.equal(getActor(["CUSTOMER", "MASTER_ADMIN"]), "MASTER");
  assert.equal(getActor(["CUSTOMER"]), null);
  assert.equal(getActor(undefined), null);
});

test("canSeePartnerTab and canSeeUsersTab: any actor's _ADMIN or _PARTNERSHIP_MANAGER, TENANT included", () => {
  for (const role of ["ECO_ADMIN", "ENTERPRISE_PARTNERSHIP_MANAGER", "TENANT_ADMIN", "TENANT_PARTNERSHIP_MANAGER"]) {
    assert.equal(canSeePartnerTab([role]), true);
    assert.equal(canSeeUsersTab([role]), true);
  }
  assert.equal(canSeePartnerTab(["CUSTOMER"]), false);
});

test("canSeeTenantOnboarding hides the TENANT actor entirely, even TENANT_ADMIN, but allows every other actor", () => {
  assert.equal(canSeeTenantOnboarding(["TENANT_ADMIN"]), false);
  assert.equal(canSeeTenantOnboarding(["TENANT_PARTNERSHIP_MANAGER"]), false);
  assert.equal(canSeeTenantOnboarding(["MASTER_ADMIN"]), true);
  assert.equal(canSeeTenantOnboarding(["ECO_PARTNERSHIP_MANAGER"]), true);
});

test("canSeeDataAccessRulesSubTab is _ADMIN-only, any actor", () => {
  assert.equal(canSeeDataAccessRulesSubTab(["TENANT_ADMIN"]), true);
  assert.equal(canSeeDataAccessRulesSubTab(["TENANT_PARTNERSHIP_MANAGER"]), false);
});

test("canSeeRolesAndPermissionsSubTabs is restricted to the ECO actor only, unlike the other gates above", () => {
  assert.equal(canSeeRolesAndPermissionsSubTabs(["ECO_ADMIN"]), true);
  assert.equal(canSeeRolesAndPermissionsSubTabs(["ECO_PARTNERSHIP_MANAGER"]), true);
  assert.equal(canSeeRolesAndPermissionsSubTabs(["MASTER_ADMIN"]), false);
  assert.equal(canSeeRolesAndPermissionsSubTabs(["ENTERPRISE_ADMIN"]), false);
});
