import test from "node:test";
import assert from "node:assert/strict";
import { shortId } from "./shortId.js";

test("keeps short ids, trims long ones and handles missing values", () => {
  assert.equal(shortId("INV-001"), "INV-001");
  assert.equal(shortId("6b229af890174c788fa9282b"), "…8fa9282b");
  assert.equal(shortId(null), "—");
});
