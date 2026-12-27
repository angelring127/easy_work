import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { locales } from "@/lib/i18n-config";
import { isPushEndpoint, pushConfiguration } from "@/lib/push/config";
import { createClient, createPureClient } from "@/lib/supabase/server";

const cookieName = "workeasy-schedule-push";
const subscriptionSchema = z.object({
  endpoint: z.string().max(2048).refine(isPushEndpoint),
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
  }),
  locale: z.enum(locales),
});

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

function failure(code: string, status: number) {
  return reply({ error: `schedulePush.${code}` }, status);
}

async function identity() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const account = z.uuid().safeParse(data?.claims.sub);
  const session = z.uuid().safeParse(data?.claims.session_id);
  return account.success && session.success && data?.claims.is_anonymous !== true
    ? { account: account.data, session: session.data }
    : null;
}

function sameOrigin(request: NextRequest) {
  const host = request.headers.get("host");
  // Next may normalize a loopback URL to localhost. Match the browser-facing Host.
  return Boolean(host && request.headers.get("origin") === `${request.nextUrl.protocol}//${host}`);
}

function deviceId(request: NextRequest) {
  return z.uuid().safeParse(request.cookies.get(cookieName)?.value).data;
}

export async function GET(request: NextRequest) {
  const auth = await identity();
  if (!auth) return failure("unauthorized", 401);
  const config = pushConfiguration();
  const device = deviceId(request);
  if (!config || config.host !== request.headers.get("host")) return reply({ publicKey: null, enabled: false });
  if (!device) return reply({ publicKey: config.vapid.publicKey, enabled: false });
  const db = await createPureClient();
  const { data, error } = await db.from("schedule_push_subscriptions").select("id")
    .eq("id", device).eq("account_id", auth.account).eq("session_id", auth.session).maybeSingle();
  if (error) return failure("error", 503);
  return reply({ publicKey: config.vapid.publicKey, enabled: Boolean(data) });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return failure("unauthorized", 403);
  const auth = await identity();
  if (!auth) return failure("unauthorized", 401);
  const config = pushConfiguration();
  if (!config) return failure("unavailable", 503);
  if (request.headers.get("origin") !== config.origin) return failure("unauthorized", 403);

  const input = subscriptionSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return failure("error", 400);
  const previous = deviceId(request);
  const db = await createPureClient();
  const { data, error } = await db.rpc("register_schedule_push", {
    p_account: auth.account,
    p_session: auth.session,
    p_previous: previous ?? null,
    p_endpoint: input.data.endpoint,
    p_p256dh: input.data.keys.p256dh,
    p_auth: input.data.keys.auth,
    p_locale: input.data.locale,
  });
  if (error || !data) return failure("error", 503);

  const response = reply({ enabled: true });
  response.cookies.set(cookieName, data, {
    path: "/", secure: request.nextUrl.protocol === "https:", sameSite: "lax", httpOnly: true,
    maxAge: 365 * 24 * 60 * 60,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return failure("unauthorized", 403);
  const auth = await identity();
  if (!auth) return failure("unauthorized", 401);
  const device = deviceId(request);
  if (device) {
    const db = await createPureClient();
    const { error } = await db.from("schedule_push_subscriptions").delete()
      .eq("id", device).eq("account_id", auth.account).eq("session_id", auth.session);
    if (error) return failure("error", 503);
  }
  const response = reply({ enabled: false });
  response.cookies.delete(cookieName);
  return response;
}
