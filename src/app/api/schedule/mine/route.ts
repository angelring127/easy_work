import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

function failure(code: string, status: number) {
  return NextResponse.json({ success: false, error: `mySchedule.error.${code}` }, { status });
}

function rpcFailure(error: { code: string; message: string }) {
  if (error.code === "42501") return failure("forbidden", 403);
  if (error.code === "22023") return failure("invalid", 400);
  if (["PGRST202", "42883", "42P01"].includes(error.code)) return failure("unavailable", 503);
  console.error("Employee schedule RPC failed", error.code, error.message);
  return failure("unavailable", 500);
}

export async function GET(request: NextRequest) {
  const date = z.iso.date().safeParse(request.nextUrl.searchParams.get("date"));
  if (!date.success) return failure("invalid", 400);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return failure("unauthorized", 401);
  const { data, error } = await supabase.rpc("employee_schedule_overview", { p_date: date.data });
  if (error) return rpcFailure(error);
  return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: NextRequest) {
  const id = z.uuid().safeParse((await request.json().catch(() => null))?.id);
  if (!id.success) return failure("invalid", 400);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return failure("unauthorized", 401);
  const { data, error } = await supabase.rpc("employee_schedule_mark_read", { p_id: id.data });
  if (error) return rpcFailure(error);
  if (!data) return failure("notFound", 404);
  return NextResponse.json({ success: true });
}
