import test from "node:test";
import assert from "node:assert/strict";
import { generateRandomString, generateCodeVerifier, generateCodeChallenge } from "./pkce.js";

test("generateRandomString returns a fresh, unpadded base64url string each call", () => {
  const value = generateRandomString(32);
  assert.match(value, /^[A-Za-z0-9_-]+$/);
  assert.ok(value.length >= 40, "32 random bytes should base64url-encode to well over 40 characters");
  assert.notEqual(generateRandomString(32), generateRandomString(32));
});

test("generateCodeVerifier delegates to generateRandomString, so it is also fresh each call", () => {
  assert.notEqual(generateCodeVerifier(), generateCodeVerifier());
});

test("generateCodeChallenge is a deterministic function of the verifier (SHA-256, base64url, no padding)", async () => {
  const verifier = "fixed-test-verifier-for-reproducibility";
  const challengeA = await generateCodeChallenge(verifier);
  const challengeB = await generateCodeChallenge(verifier);
  assert.equal(challengeA, challengeB);
  assert.match(challengeA, /^[A-Za-z0-9_-]+$/);
  assert.notEqual(await generateCodeChallenge("a-different-verifier"), challengeA);
});
