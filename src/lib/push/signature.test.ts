import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { schedulePushNonce } from "./signature";

const nonce = "962e12d9-db93-4470-8752-3b427bbf699a";
const secret = "test-only-secret-for-schedule-queue";
const now = 1798349831000;

function signedAt(seconds: number) {
  const signature = createHmac("sha256", secret)
    .update(`workeasy-schedule-push.v1:${seconds}:${nonce}`).digest("hex");
  return new Headers({
    "X-Workeasy-Push-Time": String(seconds),
    "X-Workeasy-Push-Nonce": nonce,
    "X-Workeasy-Push-Signature": signature,
  });
}

test("only returns a fresh nonce with a verified schedule signature", () => {
  const seconds = now / 1000;
  assert.equal(schedulePushNonce(signedAt(seconds), secret, now), nonce);
  assert.equal(schedulePushNonce(signedAt(seconds - 91), secret, now), null);
  assert.equal(schedulePushNonce(signedAt(seconds + 11), secret, now), null);
  assert.equal(schedulePushNonce(signedAt(seconds), "different-secret", now), null);
  const tampered = signedAt(seconds);
  tampered.set("X-Workeasy-Push-Nonce", "87e487f3-ecc3-498d-a2ee-e6713dfb7ce5");
  assert.equal(schedulePushNonce(tampered, secret, now), null);
});
