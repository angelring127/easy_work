import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  buildDashboardWeekOverview,
  type DashboardAssignmentInput,
  type DashboardMemberInput,
} from "@/lib/dashboard/overview";
import {
  isOperatingPatternStorageMissing,
  loadOperatingPatterns,
} from "@/lib/schedule/operating-pattern-settings";
import { createClient, createPureClient } from "@/lib/supabase/server";
import type { OperatingPatternPayload } from "@/lib/validations/schedule/operating-patterns";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const querySchema = z.object({
  storeId: z.string().uuid(),
  from: dateSchema,
  to: dateSchema,
  today: dateSchema,
});

const managerRoles = new Set(["MASTER", "SUB_MANAGER", "SUB"]);
const includedStatuses = ["ASSIGNED", "CONFIRMED"];

type StoreUserRow = {
  id: string;
  user_id: string | null;
  name: string | null;
  is_guest: boolean | null;
  is_active: boolean;
  metadata: Record<string, unknown> | null;
};

type AssignmentRow = {
  id: string;
  user_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: string;
  work_items:
    | {
        name: string | null;
        unpaid_break_min: number | null;
      }
    | Array<{
        name: string | null;
        unpaid_break_min: number | null;
      }>
    | null;
  store_users:
    | { name: string | null }
    | Array<{ name: string | null }>
    | null;
};

function firstRelation<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) {
    return value[0] || null;
  }
  return value;
}

function parseDate(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDates(from: string, to: string): string[] {
  const dates: string[] = [];
  for (
    let cursor = parseDate(from);
    cursor <= parseDate(to);
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)
  ) {
    dates.push(toDateKey(cursor));
  }
  return dates;
}

function desiredWeeklyHours(metadata: Record<string, unknown> | null): number | null {
  const value = metadata?.desired_weekly_hours;
  return typeof value === "number" ? value : null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    storeId: searchParams.get("store_id"),
    from: searchParams.get("from"),
    to: searchParams.get("to"),
    today: searchParams.get("today"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { storeId, from, to, today } = parsed.data;
  const dates = getDates(from, to);
  if (dates.length !== 7) {
    return NextResponse.json(
      { success: false, error: "A seven-day range is required" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: authResult, error: authError } = await supabase.auth.getUser();
  if (authError || !authResult.user) {
    return NextResponse.json(
      { success: false, error: "unauthorized" },
      { status: 401 }
    );
  }

  const adminDb = (await createPureClient()) as any;
  const [{ data: store }, { data: storeRole }] = await Promise.all([
    adminDb.from("stores").select("id, owner_id").eq("id", storeId).single(),
    adminDb
      .from("user_store_roles")
      .select("role, status")
      .eq("store_id", storeId)
      .eq("user_id", authResult.user.id)
      .eq("status", "ACTIVE")
      .maybeSingle(),
  ]);

  const isOwner = store?.owner_id === authResult.user.id;
  const hasStoreAccess = isOwner || Boolean(storeRole);
  if (!store || !hasStoreAccess) {
    return NextResponse.json(
      { success: false, error: "Insufficient permissions" },
      { status: 403 }
    );
  }

  const isManager = isOwner || managerRoles.has(storeRole?.role || "");
  const { data: currentMember } = await adminDb
    .from("store_users")
    .select("id, user_id, name, is_guest, is_active, metadata")
    .eq("store_id", storeId)
    .eq("user_id", authResult.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!isManager && !currentMember) {
    return NextResponse.json(
      { success: false, error: "Store member not found" },
      { status: 403 }
    );
  }

  const membersQuery = adminDb
    .from("store_users")
    .select("id, user_id, name, is_guest, is_active, metadata")
    .eq("store_id", storeId)
    .eq("is_active", true)
    .order("name");
  const assignmentsQuery = adminDb
    .from("schedule_assignments")
    .select(
      `
        id,
        user_id,
        date,
        start_time,
        end_time,
        status,
        work_items(name, unpaid_break_min),
        store_users(name)
      `
    )
    .eq("store_id", storeId)
    .gte("date", from)
    .lte("date", to)
    .in("status", includedStatuses)
    .order("date")
    .order("start_time");

  if (!isManager) {
    membersQuery.eq("id", currentMember.id);
    assignmentsQuery.eq("user_id", currentMember.id);
  }

  const [membersResult, assignmentsResult, invitationsResult] = await Promise.all([
    membersQuery,
    assignmentsQuery,
    isManager
      ? adminDb
          .from("invitations")
          .select("id", { count: "exact", head: true })
          .eq("store_id", storeId)
          .eq("status", "PENDING")
      : Promise.resolve({ count: 0, error: null }),
  ]);

  const firstError = membersResult.error || assignmentsResult.error;
  if (firstError) {
    return NextResponse.json(
      { success: false, error: firstError.message },
      { status: 500 }
    );
  }

  const memberRows = (membersResult.data || []) as StoreUserRow[];
  const memberIds = memberRows.map((member) => member.id);
  const [jobRolesResult, storeJobRolesResult] = isManager
    ? await Promise.all([
        adminDb
          .from("user_store_job_roles")
          .select("user_id, job_role_id")
          .eq("store_id", storeId)
          .in(
            "user_id",
            memberIds.length > 0
              ? memberIds
              : ["00000000-0000-0000-0000-000000000000"]
          ),
        adminDb
          .from("store_job_roles")
          .select("id, name")
          .eq("store_id", storeId)
          .eq("active", true),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];

  if (jobRolesResult.error || storeJobRolesResult.error) {
    const error = jobRolesResult.error || storeJobRolesResult.error;
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  let patterns: OperatingPatternPayload[] = [];
  if (isManager) {
    try {
      patterns = await loadOperatingPatterns(adminDb, storeId);
    } catch (error) {
      if (!isOperatingPatternStorageMissing(error)) {
        throw error;
      }
    }
  }

  const authMetadataById = new Map<string, Record<string, unknown>>();
  if (isManager) {
    const authUsers = await adminDb.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (!authUsers.error) {
      for (const authUser of authUsers.data.users) {
        authMetadataById.set(authUser.id, authUser.user_metadata || {});
      }
    }
  } else {
    authMetadataById.set(
      authResult.user.id,
      (authResult.user.user_metadata || {}) as Record<string, unknown>
    );
  }

  const roleIdsByUser = new Map<string, string[]>();
  for (const row of jobRolesResult.data || []) {
    const roleIds = roleIdsByUser.get(row.user_id) || [];
    roleIds.push(row.job_role_id);
    roleIdsByUser.set(row.user_id, roleIds);
  }

  const roleNames = new Map<string, string>(
    (storeJobRolesResult.data || []).map((role: { id: string; name: string }) => [
      role.id,
      role.name,
    ])
  );
  const memberById = new Map(memberRows.map((member) => [member.id, member]));
  const members: DashboardMemberInput[] = memberRows.map((member) => {
    const authMetadata = member.user_id
      ? authMetadataById.get(member.user_id) || null
      : null;
    return {
      id: member.id,
      name:
        member.name ||
        (typeof authMetadata?.name === "string" ? authMetadata.name : null) ||
        (typeof authMetadata?.invited_name === "string"
          ? authMetadata.invited_name
          : null),
      desiredWeeklyHours:
        desiredWeeklyHours(member.metadata) ?? desiredWeeklyHours(authMetadata),
    };
  });
  const assignments: DashboardAssignmentInput[] = (
    (assignmentsResult.data || []) as AssignmentRow[]
  ).map((assignment) => {
    const workItem = firstRelation(assignment.work_items);
    const joinedMember = firstRelation(assignment.store_users);
    return {
      id: assignment.id,
      userId: assignment.user_id,
      userName: joinedMember?.name || memberById.get(assignment.user_id)?.name || null,
      workItemName: workItem?.name || null,
      date: assignment.date,
      startTime: assignment.start_time,
      endTime: assignment.end_time,
      status: assignment.status,
      unpaidBreakMin: workItem?.unpaid_break_min || 0,
      roleIds: roleIdsByUser.get(assignment.user_id) || [],
    };
  });

  const overview = buildDashboardWeekOverview({
    dates,
    assignments,
    members,
    patterns,
    roleNames,
  });
  const todaySummary = overview.days.find((day) => day.date === today) || null;

  return NextResponse.json({
    success: true,
    data: {
      ...overview,
      period: { from, to, today },
      permissions: { isManager },
      activeStaff: isManager ? memberRows.length : 1,
      pendingInvitations: invitationsResult.error
        ? 0
        : invitationsResult.count || 0,
      today: todaySummary,
    },
  });
}
