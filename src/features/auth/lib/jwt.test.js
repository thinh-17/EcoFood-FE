import test from "node:test";
import assert from "node:assert/strict";
import { decodeJwt, isJwtExpired } from "./jwt.js";

function tokenFor(payload) {
  const base64 = Buffer.from(JSON.stringify(payload), "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${base64}.signature`;
}

test("decodeJwt reads only the payload segment, regardless of header/signature content", () => {
  assert.deepEqual(decodeJwt(tokenFor({ sub: "u1", roles: ["TENANT_ADMIN"] })), {
    sub: "u1",
    roles: ["TENANT_ADMIN"],
  });
});

test("isJwtExpired is false while exp is in the future, true once it has passed", () => {
  const future = Math.floor(Date.now() / 1000) + 3600;
  const past = Math.floor(Date.now() / 1000) - 3600;
  assert.equal(isJwtExpired(tokenFor({ exp: future })), false);
  assert.equal(isJwtExpired(tokenFor({ exp: past })), true);
});

test("isJwtExpired fails closed: no exp claim, or a token that can't be decoded at all, both count as expired", () => {
  assert.equal(isJwtExpired(tokenFor({ sub: "u1" })), true);
  assert.equal(isJwtExpired("not-a-jwt"), true);
});
