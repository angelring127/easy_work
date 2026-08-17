import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { differenceInDays, endOfWeek, startOfWeek } from "date-fns";

// 스케줄 복사 스키마
const CopyWeekSchema = z.object({
  store_id: z.string().uuid(),
  source_week_start: z.string(), // ISO date
  target_week_start: z.string(), // ISO date
});

/**
 * 주 단위 스케줄 복사
 * POST /api/schedule/copy-week
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const body = await request.json();
  const parsed = CopyWeekSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) {
    return NextResponse.json(
      { success: false, error: "unauthorized" },
      { status: 401 }
    );
  }

  const { store_id, source_week_start, target_week_start } = parsed.data;

  try {
    // 권한 확인: 매장 관리자만 복사 가능
    const { data: userRole, error: roleError } = await supabase
      .from("user_store_roles")
      .select("role")
      .eq("store_id", store_id)
      .eq("user_id", user.user.id)
      .eq("status", "ACTIVE")
      .single();

    if (
      roleError ||
      !userRole ||
      !["MASTER", "SUB", "SUB_MANAGER"].includes(userRole.role)
    ) {
      return NextResponse.json(
        { success: false, error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    // 주 범위 계산 (로컬 타임존 사용)
    const sourceWeekStart = startOfWeek(
      new Date(source_week_start + "T00:00:00"),
      { weekStartsOn: 1 }
    );
    const sourceWeekEnd = endOfWeek(
      new Date(source_week_start + "T00:00:00"),
      { weekStartsOn: 1 }
    );
    const targetWeekStart = startOfWeek(
      new Date(target_week_start + "T00:00:00"),
      { weekStartsOn: 1 }
    );
    const targetWeekEnd = endOfWeek(
      new Date(target_week_start + "T00:00:00"),
      { weekStartsOn: 1 }
    );

    // 요일 차이 계산 (월요일 기준)
    const dayDifference = differenceInDays(targetWeekStart, sourceWeekStart);

    if (dayDifference === 0) {
      return NextResponse.json(
        { success: false, error: "Source and target weeks must be different" },
        { status: 400 }
      );
    }

    // 날짜 문자열 변환 (YYYY-MM-DD 형식, 로컬 타임존 기준)
    const formatDateStr = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const sourceWeekStartStr = formatDateStr(sourceWeekStart);
    const sourceWeekEndStr = formatDateStr(sourceWeekEnd);
    const targetWeekStartStr = formatDateStr(targetWeekStart);
    const targetWeekEndStr = formatDateStr(targetWeekEnd);

    console.log("스케줄 복사 시작:", {
      source_week_start: source_week_start,
      target_week_start: target_week_start,
      sourceWeekStartStr,
      sourceWeekEndStr,
      targetWeekStartStr,
      targetWeekEndStr,
      dayDifference,
    });

    // 소스 주의 스케줄을 먼저 조회 (삭제 전에 조회해야 함)
    // inner join 대신 left join 사용하여 모든 스케줄 조회
    const { data: sourceAssignments, error: sourceError } = await supabase
      .from("schedule_assignments")
      .select(
        `
        *,
        work_items(
          id,
          name
        ),
        store_users(
          id,
          name,
          user_id
        )
      `
      )
      .eq("store_id", store_id)
      .gte("date", sourceWeekStartStr)
      .lte("date", sourceWeekEndStr)
      .eq("status", "ASSIGNED");

    if (sourceError) {
      console.error("소스 스케줄 조회 오류:", sourceError);
      return NextResponse.json(
        { success: false, error: "Failed to fetch source assignments" },
        { status: 500 }
      );
    }

    console.log("소스 스케줄 조회 결과:", {
      count: sourceAssignments?.length || 0,
      dates: sourceAssignments?.map((a) => a.date) || [],
    });

    // 대상 주를 삭제하기 전에 실제로 복사할 수 있는 스케줄을 먼저 만든다.
    // 빈 주 또는 참조 데이터가 손상된 주를 선택해도 대상 스케줄이 지워지면 안 된다.
    const newAssignments = (sourceAssignments || [])
      .filter((assignment) => {
        const hasWorkItem =
          assignment.work_items !== null && assignment.work_items !== undefined;
        const hasStoreUser =
          assignment.store_users !== null && assignment.store_users !== undefined;

        if (!hasWorkItem || !hasStoreUser) {
          console.log("스케줄 필터링 제외:", {
            date: assignment.date,
            hasWorkItem,
            hasStoreUser,
            work_items: assignment.work_items,
            store_users: assignment.store_users,
          });
        }

        return hasWorkItem && hasStoreUser;
      })
      .map((assignment) => {
        const [year, month, day] = assignment.date.split("-").map(Number);
        const sourceDate = new Date(year, month - 1, day);
        const sourceDayOfWeek = (sourceDate.getDay() + 6) % 7;
        const targetDate = new Date(targetWeekStart);
        targetDate.setDate(targetWeekStart.getDate() + sourceDayOfWeek);
        const targetDateStr = formatDateStr(targetDate);

        console.log("스케줄 복사 매핑:", {
          sourceDate: assignment.date,
          sourceDayOfWeek,
          targetDate: targetDateStr,
          dayDifference,
          user_id: assignment.user_id,
          work_item_id: assignment.work_item_id,
          start_time: assignment.start_time,
          end_time: assignment.end_time,
        });

        return {
          store_id: assignment.store_id,
          user_id: assignment.user_id,
          work_item_id: assignment.work_item_id,
          date: targetDateStr,
          start_time: assignment.start_time,
          end_time: assignment.end_time,
          status: "ASSIGNED" as const,
          notes: assignment.notes || null,
          created_by: user.user.id,
        };
      });

    console.log("복사할 스케줄 개수:", {
      sourceCount: sourceAssignments?.length || 0,
      filteredCount: newAssignments.length,
      newAssignments: newAssignments.map((assignment) => ({
        date: assignment.date,
        user_id: assignment.user_id,
        work_item_id: assignment.work_item_id,
      })),
    });

    if (newAssignments.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No valid schedules to copy",
          copied_count: 0,
          deleted_count: 0,
        },
        { status: 422 }
      );
    }

    // 대상 주의 기존 스케줄 조회 및 삭제
    let existingAssignments: Array<{
      id: string;
      store_id: string;
      user_id: string;
      work_item_id: string;
      date: string;
      start_time: string;
      end_time: string;
      status: string;
      notes: string | null;
      created_by: string;
      created_at: string;
      updated_at: string;
    }> = [];
    const deletedAssignmentBackups: typeof existingAssignments = [];

    const { data: targetAssignments, error: fetchError } = await supabase
      .from("schedule_assignments")
      .select(
        "id, store_id, user_id, work_item_id, date, start_time, end_time, status, notes, created_by, created_at, updated_at"
      )
      .eq("store_id", store_id)
      .gte("date", targetWeekStartStr)
      .lte("date", targetWeekEndStr)
      .eq("status", "ASSIGNED");

    if (fetchError) {
      console.error("기존 스케줄 조회 오류:", fetchError);
      return NextResponse.json(
        { success: false, error: "Failed to fetch existing assignments" },
        { status: 500 }
      );
    }

    existingAssignments = targetAssignments || [];

    console.log("타겟 주 스케줄 조회 결과 (삭제 대상):", {
      count: existingAssignments.length,
      dates: existingAssignments.map((a) => a.date),
      targetWeekStartStr,
      targetWeekEndStr,
    });

    // 타겟 주의 모든 스케줄 삭제 (소스 주의 스케줄을 복사하기 전에)
    if (existingAssignments.length > 0) {
      const deleteIds = existingAssignments.map((a) => a.id);

      console.log("삭제할 스케줄:", {
        count: deleteIds.length,
        ids: deleteIds,
        dates: existingAssignments.map((a) => a.date),
      });

      // 배치 삭제 (Supabase는 최대 1000개까지 한 번에 삭제 가능)
      const batchSize = 1000;
      for (let i = 0; i < deleteIds.length; i += batchSize) {
        const batch = deleteIds.slice(i, i + batchSize);
        const { error: deleteError } = await supabase
          .from("schedule_assignments")
          .delete()
          .in("id", batch);

        if (deleteError) {
          if (deletedAssignmentBackups.length > 0) {
            const { error: restoreError } = await supabase
              .from("schedule_assignments")
              .insert(deletedAssignmentBackups);
            if (restoreError) {
              console.error("부분 삭제 롤백 오류:", restoreError);
            }
          }
          console.error("기존 스케줄 삭제 오류:", {
            error: deleteError,
            batchIndex: i,
            batchSize: batch.length,
          });
          return NextResponse.json(
            { success: false, error: "Failed to delete existing assignments" },
            { status: 500 }
          );
        }

        const batchIds = new Set(batch);
        deletedAssignmentBackups.push(
          ...existingAssignments.filter((assignment) =>
            batchIds.has(assignment.id)
          )
        );
      }

      console.log("타겟 주 스케줄 삭제 완료:", {
        deletedCount: deleteIds.length,
      });
    }

    // 배치 삽입
    const { data: insertedAssignments, error: insertError } = await supabase
      .from("schedule_assignments")
      .insert(newAssignments)
      .select();

    if (insertError) {
      if (deletedAssignmentBackups.length > 0) {
        const { error: restoreError } = await supabase
          .from("schedule_assignments")
          .insert(deletedAssignmentBackups);
        if (restoreError) {
          console.error("스케줄 복사 실패 롤백 오류:", restoreError);
        }
      }
      console.error("스케줄 복사 삽입 오류:", {
        error: insertError,
        message: insertError.message,
        details: insertError.details,
        hint: insertError.hint,
        code: insertError.code,
        newAssignmentsCount: newAssignments.length,
        firstAssignment: newAssignments[0],
      });
      return NextResponse.json(
        {
          success: false,
          error: insertError.message || "Failed to insert assignments",
          details: insertError.details,
        },
        { status: 500 }
      );
    }

    console.log("스케줄 복사 완료:", {
      insertedCount: insertedAssignments?.length || 0,
      deletedCount: existingAssignments?.length || 0,
    });

    return NextResponse.json({
      success: true,
      message: "Schedule copied successfully",
      copied_count: insertedAssignments?.length || 0,
      deleted_count: existingAssignments?.length || 0,
    });
  } catch (error) {
    console.error("스케줄 복사 중 오류:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
