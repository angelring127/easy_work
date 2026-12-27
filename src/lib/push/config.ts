import "server-only";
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
  const origin = process.env.SCHEDULE_PUSH_APP_ORIGIN;
  const url = origin ? URL.parse(origin) : null;
  const validOrigin = url && url.origin === origin && (url.protocol === "https:"
    || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)));
  return vapid.success && secret && secret.length >= 32 && validOrigin && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? { vapid: vapid.data, secret, origin: url.origin, host: url.host }
    : null;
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
