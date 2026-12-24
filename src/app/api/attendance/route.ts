import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const date = z.iso.date();
const querySchema = z.object({
  storeId: z.string().uuid(),
  date: date.optional(),
  to: date.optional(),
});
const analyticsQuerySchema = z.object({
  storeId: z.string().uuid().optional(),
  date,
  to: date,
});
const mutationSchema = z.object({
  storeId: z.string().uuid(),
  action: z.enum([
    "clock_in",
    "clock_out",
    "break_start",
    "break_end",
    "adjust",
    "request",
    "reject",
  ]),
  operationId: z.string().uuid(),
  version: z.number().int().nonnegative(),
  recordId: z.string().uuid().nullish(),
  assignmentId: z.string().uuid().nullish(),
  memberId: z.string().uuid().optional(),
  date: date.optional(),
  clockInAt: z.iso.datetime({ offset: true }).nullable().optional(),
  clockOutAt: z.iso.datetime({ offset: true }).nullable().optional(),
  breakEndAt: z.iso.datetime({ offset: true }).nullable().optional(),
  breakSeconds: z.number().int().nonnegative().max(2147483647).optional(),
  reason: z.string().trim().max(500).optional(),
  requestId: z.string().uuid().optional(),
});

const knownErrors = new Set([
  "invalid_input",
  "invalid_range",
  "invalid_state",
  "invalid_time",
  "invalid_break",
  "stale_record",
  "not_found",
  "reason_required",
  "request_exists",
  "overlap",
]);

function fail(code: string, status: number) {
  return NextResponse.json(
    { success: false, error: `attendance.error.${code}` },
    { status },
  );
}

function rpcError(error: { code: string; message: string }) {
  if (error.code === "42501") return fail("forbidden", 403);
  if (error.code === "23505" || error.code === "40001")
    return fail("stale_record", 409);
  if (knownErrors.has(error.message))
    return fail(error.message, error.message === "stale_record" ? 409 : 400);
  if (["PGRST202", "42883", "42P01"].includes(error.code))
    return fail("migration_required", 503);
  console.error("Attendance RPC failed", error.code, error.message);
  return fail("unexpected", 500);
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const scope = params.get("scope");
  const analytics = scope === "analytics";
  const parsed = scope === "current"
    ? null
    : (analytics ? analyticsQuerySchema : querySchema).safeParse({
        storeId: params.get("store_id") ?? undefined,
        date: params.get("date") ?? undefined,
        to: params.get("to") ?? undefined,
      });
  if (parsed && !parsed.success) return fail("invalid_input", 400);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthorized", 401);
  const { data, error } = await (parsed === null
    ? supabase.rpc("attendance_current")
    : analytics ? supabase.rpc("attendance_analytics", {
        p_from: parsed.data.date,
        p_to: parsed.data.to,
        p_store: parsed.data.storeId,
      })
    : supabase.rpc("attendance_overview", {
        p_store: parsed.data.storeId,
        p_date: parsed.data.date,
        p_to: parsed.data.to,
      }));
  if (error) return rpcError(error);
  return NextResponse.json(
    { success: true, data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const parsed = mutationSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return fail("invalid_input", 400);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("unauthorized", 401);
  const { storeId, ...payload } = parsed.data;
  const { data, error } = await supabase.rpc("attendance_mutate", {
    p_store: storeId,
    p_payload: payload,
  });
  if (error) return rpcError(error);
  return NextResponse.json({ success: true, data });
}
