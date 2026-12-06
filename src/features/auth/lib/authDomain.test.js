import test from "node:test";
import assert from "node:assert/strict";
import { resolveLoginDomain } from "./authDomain.js";

// The bare-localhost branch reads import.meta.env.VITE_DEV_TENANT_DOMAIN, a
// Vite build-time replacement that does not exist under plain `node --test`
// — so it isn't exercised here; only the two branches below are reachable
// without a Vite transform.

test("resolveLoginDomain prefers an explicit currentTenantDomain over the browser location", () => {
  globalThis.window = { location: { hostname: "acme.ecofood.com", host: "acme.ecofood.com:5173" } };
  try {
    assert.equal(resolveLoginDomain("explicit.tenant.com"), "explicit.tenant.com");
  } finally {
    delete globalThis.window;
  }
});

test("resolveLoginDomain falls back to window.location.host (port included) for a real tenant host", () => {
  globalThis.window = { location: { hostname: "acme.ecofood.com", host: "acme.ecofood.com:5173" } };
  try {
    assert.equal(resolveLoginDomain(undefined), "acme.ecofood.com:5173");
  } finally {
    delete globalThis.window;
  }
});
