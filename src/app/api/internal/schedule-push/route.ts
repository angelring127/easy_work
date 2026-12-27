import { sendNotification, WebPushError } from "web-push";
import { NextResponse } from "next/server";
import { defaultLocale, isValidLocale, t } from "@/lib/i18n";
import { authorizedPushRunner, isPushEndpoint, pushConfiguration } from "@/lib/push/config";
import { createPureClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type Claim = Database["public"]["Functions"]["claim_schedule_push"]["Returns"][number];

export async function POST(request: Request) {
  const config = pushConfiguration();
  if (!config || !authorizedPushRunner(request.headers.get("authorization"), config.secret)) {
    return NextResponse.json({ error: "schedulePush.unauthorized" }, { status: 401 });
  }

  const vapidDetails = config.vapid;
  const db = await createPureClient();
  const { data, error } = await db.rpc("claim_schedule_push");
  if (error) {
    console.error("Schedule push claim failed", error.code);
    return NextResponse.json({ error: "schedulePush.error" }, { status: 503 });
  }

  async function deliver(job: Claim) {
    const scoped = () => db.from("schedule_push_deliveries")
      .delete().eq("id", job.id).eq("claim_token", job.claim_token);
    if (!isPushEndpoint(job.endpoint)) {
      const { error } = await scoped();
      return !error;
    }
    const locale = isValidLocale(job.locale) ? job.locale : defaultLocale;
    try {
      await sendNotification({
        endpoint: job.endpoint,
        keys: { p256dh: job.p256dh, auth: job.auth_secret },
      }, JSON.stringify({
        id: job.change_id,
        locale,
        title: t("schedulePush.title", locale),
        body: t("schedulePush.body", locale),
      }), { vapidDetails, TTL: 24 * 60 * 60, urgency: "high", timeout: 5000 });
    } catch (cause) {
      if (cause instanceof WebPushError && [404, 410].includes(cause.statusCode)) {
        const { error } = await db.from("schedule_push_subscriptions").delete()
          .eq("id", job.subscription_id).eq("session_id", job.session_id);
        if (error) return false;
        const { error: cleanup } = await scoped();
        return !cleanup;
      }
      if (job.attempts < 5) {
        const available = new Date(Date.now() + 60_000 * 2 ** (job.attempts - 1)).toISOString();
        const { error } = await db.from("schedule_push_deliveries").update({ available_at: available, claim_token: null })
          .eq("id", job.id).eq("claim_token", job.claim_token);
        if (error) console.error("Schedule push retry scheduling failed", error.code);
      }
      console.warn("Schedule push failed", cause instanceof WebPushError ? cause.statusCode : "network");
      return false;
    }
    const { error } = await scoped();
    return !error;
  }

  const pending = data ?? [];
  let handled = 0;
  for (let i = 0; i < pending.length; i += 10) {
    handled += (await Promise.all(pending.slice(i, i + 10).map(deliver))).filter(Boolean).length;
  }
  return NextResponse.json({ processed: pending.length, handled });
}
