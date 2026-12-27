import "server-only";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

const vapidSchema = z.object({
  publicKey: z.string().regex(/^[A-Za-z0-9_-]{87}$/),
  privateKey: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  subject: z.string().regex(/^mailto:[^\s@]+@[^\s@]+$/),
});

export function pushConfiguration() {
  const vapid = vapidSchema.safeParse({
    publicKey: process.env.SCHEDULE_PUSH_PUBLIC_KEY,
    privateKey: process.env.SCHEDULE_PUSH_PRIVATE_KEY,
    subject: process.env.SCHEDULE_PUSH_SUBJECT,
  });
  const secret = process.env.SCHEDULE_PUSH_CRON_SECRET;
  return vapid.success && secret && secret.length >= 32 && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? { vapid: vapid.data, secret }
    : null;
}

export function authorizedPushRunner(header: string | null, secret: string) {
  const received = Buffer.from(header ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function isPushEndpoint(endpoint: string) {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash) return false;
  return url.hostname === "fcm.googleapis.com"
    || url.hostname === "updates.push.services.mozilla.com"
    || url.hostname === "web.push.apple.com"
    || url.hostname.endsWith(".push.apple.com");
}
