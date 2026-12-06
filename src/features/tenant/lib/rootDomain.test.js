import test from "node:test";
import assert from "node:assert/strict";
import { getRootDomain } from "./rootDomain.js";

function withHostname(hostname, fn) {
  globalThis.window = { location: { hostname } };
  try {
    return fn();
  } finally {
    delete globalThis.window;
  }
}

test('getRootDomain collapses bare localhost and 127.0.0.1 to "localhost"', () => {
  assert.equal(withHostname("localhost", getRootDomain), "localhost");
  assert.equal(withHostname("127.0.0.1", getRootDomain), "localhost");
});

test("getRootDomain keeps only the last two labels of a real hostname, dropping any subdomain", () => {
  assert.equal(withHostname("admin.gamma.ecofood.com", getRootDomain), "ecofood.com");
  assert.equal(withHostname("ecofood.com", getRootDomain), "ecofood.com");
});
