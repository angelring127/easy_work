import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export function schedulePushNonce(headers: Headers, secret: string, now = Date.now()) {
  const nonce = z.uuid().safeParse(headers.get("x-workeasy-push-nonce"));
  const sent = headers.get("x-workeasy-push-time") ?? "";
  const signature = headers.get("x-workeasy-push-signature") ?? "";
  if (!nonce.success || !/^\d{10}$/.test(sent) || !/^[a-f0-9]{64}$/.test(signature)) return null;
  const age = Math.floor(now / 1000) - Number(sent);
  if (age < -10 || age > 90) return null;

  // This fixed-purpose endpoint does not accept or act on any request body.
  const expected = createHmac("sha256", secret)
    .update(`workeasy-schedule-push.v1:${sent}:${nonce.data}`).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex")) ? nonce.data : null;
}
