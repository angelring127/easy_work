"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Download,
  Filter,
  Users,
  Clock,
  ArrowLeft,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle } from "lucide-react";
import { StoreSwitcher } from "@/components/ui/store-switcher";
import { WeekGrid } from "@/components/schedule/week-grid";
import { UserAvailabilityCalendar } from "@/components/schedule/user-availability-calendar";
import { ScheduleExporter } from "@/components/schedule/schedule-exporter";
import {
  AutoAssignResultDialog,
  type AutoAssignResult,
} from "@/components/schedule/auto-assign-result-dialog";
import { ResponsiveHeader } from "@/components/layout/responsive-header";
import { useAuth } from "@/contexts/auth-context";
import { useStore } from "@/contexts/store-context";
import { useToast } from "@/hooks/use-toast";
import { t, type Locale } from "@/lib/i18n";
import { CrossStoreAssignment } from "@/lib/supabase/types";
import { buildCrossStoreIdentityKey } from "@/lib/schedule/cross-store-identity";
import type { DashboardDaySummary } from "@/lib/dashboard/overview";
import {
  format,
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  getWeekOfMonth,
} from "date-fns";
import { ko, enUS, ja } from "date-fns/locale";
import { UserRole } from "@/types/auth";

// 日付フォーマット용 로케일 매핑
const dateLocales = { ko, en: enUS, ja };

interface ScheduleAssignment {
  id: string;
  storeId: string;
  userId: string;
  userName: string;
  workItemId: string;
  workItemName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: "ASSIGNED" | "CONFIRMED" | "CANCELLED";
  notes?: string;
  requiredRoles: string[];
  userRoles: string[];
}

interface UserAvailability {
  id: string;
  storeId: string;
  userId: string;
  userName: string;
  date: string;
  reason?: string;
}

interface BusinessHour {
  id: string;
  store_id: string;
  weekday: number;
  open_min: number;
  close_min: number;
}

export default function SchedulePage() {
  const { locale } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { currentStore } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const currentLocale = locale as Locale;

  // 状態管理
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [assignments, setAssignments] = useState<ScheduleAssignment[]>([]);
  const [userAvailabilities, setUserAvailabilities] = useState<
    UserAvailability[]
  >([]);
  const [storeUsers, setStoreUsers] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      roles: string[];
      authUserId?: string | null;
      status?: string;
      deleted_at?: string | null;
    }>
  >([]);
  const [crossStoreAssignments, setCrossStoreAssignments] = useState<
    CrossStoreAssignment[]
  >([]);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [coverageDays, setCoverageDays] = useState<DashboardDaySummary[]>([]);
  const [coverageLoadError, setCoverageLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [weekGridLoading, setWeekGridLoading] = useState(false);
  const [canManage, setCanManage] = useState(false);
  const [workItems, setWorkItems] = useState<any[]>([]);
  const [showWorkItemsModal, setShowWorkItemsModal] = useState(false);
  const [showDeleteWeekDialog, setShowDeleteWeekDialog] = useState(false);
  const [isDeletingWeek, setIsDeletingWeek] = useState(false);
  const [isAutoAssigning, setIsAutoAssigning] = useState(false);
  const [autoAssignResult, setAutoAssignResult] =
    useState<AutoAssignResult | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Logout handler
  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push(`/${locale}/login`);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // 週の開始日と終了日を計算
  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 }); // 月曜日開始
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });

  // 기본 뷰 설정 (주간 뷰)
  useEffect(() => {
    setViewMode("week");
  }, []);

  const loadScheduleData = useCallback(async () => {
    if (!currentStore?.id) return;

    setLoading(true);
    setCoverageLoadError(false);
    try {
      // 현재 주의 시작일과 종료일 계산 (매번 새로 계산, 로컬 시간대 기준)
      const currentWeekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
      const currentWeekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
      const fromDate = format(currentWeekStart, "yyyy-MM-dd");
      const toDate = format(currentWeekEnd, "yyyy-MM-dd");

      console.log("스케줄 데이터 로드:", {
        currentWeek: format(currentWeek, "yyyy-MM-dd"),
        fromDate,
        toDate,
      });

      // API 호출 구현
      const [
        assignmentsRes,
        availabilitiesRes,
        storeUsersRes,
        crossStoreAssignmentsRes,
        businessHoursRes,
        workItemsRes,
        coverageRes,
      ] = await Promise.all([
        fetch(
          `/api/schedule/assignments?store_id=${currentStore.id}&from=${fromDate}&to=${toDate}`
        ),
        fetch(
          `/api/schedule/availability?store_id=${currentStore.id}&from=${fromDate}&to=${toDate}`
        ),
        fetch(`/api/stores/${currentStore.id}/users`),
        fetch(
          `/api/schedule/cross-store-assignments?store_id=${currentStore.id}&from=${fromDate}&to=${toDate}`
        ),
        fetch(`/api/store-business-hours?store_id=${currentStore.id}`),
        fetch(`/api/work-items?store_id=${currentStore.id}`),
        fetch(
          `/api/dashboard/overview?store_id=${currentStore.id}&from=${fromDate}&to=${toDate}&today=${format(
            new Date(),
            "yyyy-MM-dd"
          )}`
        ),
      ]);

      if (assignmentsRes.ok) {
        const assignmentsData = await assignmentsRes.json();
        const loadedAssignments = assignmentsData.data || [];

        // 현재 주 범위 내의 스케줄만 필터링 (안전장치)
        const filteredAssignments = loadedAssignments.filter(
          (a: ScheduleAssignment) => {
            return a.date >= fromDate && a.date <= toDate;
          }
        );

        console.log("로드된 스케줄:", {
          total: loadedAssignments.length,
          filtered: filteredAssignments.length,
          dates: filteredAssignments.map((a: ScheduleAssignment) => a.date),
        });

        setAssignments(filteredAssignments);
      }

      if (availabilitiesRes.ok) {
        const availabilitiesData = await availabilitiesRes.json();
        setUserAvailabilities(availabilitiesData.data || []);
      }

      if (businessHoursRes.ok) {
        const businessHoursData = await businessHoursRes.json();
        if (businessHoursData.success) {
          setBusinessHours(businessHoursData.data || []);
        }
      }

      if (coverageRes.ok) {
        const coverageData = await coverageRes.json();
        const coverageLoaded = Boolean(coverageData.success);
        setCoverageDays(coverageLoaded ? coverageData.data?.days || [] : []);
        setCoverageLoadError(!coverageLoaded);
      } else {
        setCoverageDays([]);
        setCoverageLoadError(true);
      }

      // Work Items 확인
      if (workItemsRes.ok) {
        const workItemsData = await workItemsRes.json();
        if (workItemsData.success) {
          const items = workItemsData.data || [];
          setWorkItems(items);
          // Work Items가 있으면 모달 닫기
          if (items.length > 0) {
            setShowWorkItemsModal(false);
          }
        }
      }

      // 매장 사용자 목록도 로드 (사용자 표시를 위해)
      if (storeUsersRes.ok) {
        const storeUsersData = await storeUsersRes.json();
        console.log("매장 사용자 API 응답:", storeUsersData);
        if (storeUsersData.success) {
          let members = storeUsersData.data?.members || [];

          // Part Timer는 본인만 표시
          if (currentUserRole === "PART_TIMER" && currentUserId) {
            members = members.filter(
              (m: any) => m.id === currentUserId || m.user_id === currentUserId
            );
          }

          const transformedUsers = members.map((member: any) => ({
            // Guest 사용자의 경우 user_id가 null이므로 id(store_users.id)를 사용
            id: member.id || member.user_id,
            name: member.name || member.email || "Unknown User",
            email: member.email || "",
            roles: [member.role], // 단일 역할을 배열로 변환
            authUserId: buildCrossStoreIdentityKey({
              authUserId: member.auth_user_id || null,
              isGuest: member.is_guest,
              name: member.name || null,
            }),
            status: member.status,
            deleted_at: member.deleted_at,
          }));
          console.log("변환된 사용자 목록:", transformedUsers);
          setStoreUsers(transformedUsers);
        }
      } else {
        console.error(
          "매장 사용자 API 오류:",
          storeUsersRes.status,
          storeUsersRes.statusText
        );
      }

      if (crossStoreAssignmentsRes.ok) {
        const crossStoreAssignmentsData = await crossStoreAssignmentsRes.json();
        if (crossStoreAssignmentsData.success) {
          setCrossStoreAssignments(crossStoreAssignmentsData.data || []);
        }
      } else {
        setCrossStoreAssignments([]);
      }
    } catch (error) {
      console.error("스케줄 데이터 로드 실패:", error);
      setCoverageDays([]);
      setCoverageLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [currentStore?.id, currentUserId, currentUserRole, currentWeek]);

  const handleScheduleChange = useCallback(async () => {
    if (!currentStore?.id) return;

    await Promise.all([
      loadScheduleData(),
      queryClient.invalidateQueries({
        queryKey: ["dashboard-overview", currentStore.id],
        refetchType: "all",
      }),
    ]);
  }, [currentStore?.id, loadScheduleData, queryClient]);

  const checkPermissions = useCallback(async () => {
    if (!currentStore?.id) return;

    try {
      const response = await fetch(`/api/stores/${currentStore.id}/users/me`);
      const data = await response.json();

      if (data.success && data.data) {
        const userRole = data.data.role;
        const userId = data.data.id;

        const normalizedRole =
          userRole === "SUB" ? "SUB_MANAGER" : userRole;
        const canManageSchedule =
          normalizedRole === "MASTER" || normalizedRole === "SUB_MANAGER";

        setCanManage(canManageSchedule);
        setCurrentUserRole(normalizedRole);
        setCurrentUserId(userId);
      } else {
        setCanManage(false);
        setCurrentUserRole(null);
        setCurrentUserId(null);
      }
    } catch (error) {
      console.error("권한 확인 실패:", error);
      setCanManage(false);
      setCurrentUserRole(null);
      setCurrentUserId(null);
    }
  }, [currentStore?.id]);

  // データロード
  useEffect(() => {
    if (currentStore?.id) {
      loadScheduleData();
      checkPermissions();
    }
  }, [checkPermissions, currentStore?.id, currentWeek, loadScheduleData, user]);

  // Work Items가 없고 관리자 권한이 있으면 모달 표시
  // Work Items가 있으면 모달 닫기
  useEffect(() => {
    if (workItems.length === 0 && canManage && currentStore?.id && !loading) {
      setShowWorkItemsModal(true);
    } else if (workItems.length > 0) {
      // Work Items가 있으면 모달 닫기
      setShowWorkItemsModal(false);
    }
  }, [workItems.length, canManage, currentStore?.id, loading]);

  // 페이지 포커스 시 work items 다시 확인
  useEffect(() => {
    const handleFocus = () => {
      if (currentStore?.id && canManage) {
        // work items 다시 확인
        fetch(`/api/work-items?store_id=${currentStore.id}`)
          .then((res) => res.json())
          .then((data) => {
            if (data.success) {
              const items = data.data || [];
              setWorkItems(items);
              if (items.length > 0) {
                setShowWorkItemsModal(false);
              }
            }
          })
          .catch((error) => {
            console.error("Work items 확인 오류:", error);
          });
      }
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [currentStore?.id, canManage]);

  // 週移動
  const goToPreviousWeek = () => {
    setCurrentWeek(subWeeks(currentWeek, 1));
  };

  const goToNextWeek = () => {
    setCurrentWeek(addWeeks(currentWeek, 1));
  };

  const goToCurrentWeek = () => {
    setCurrentWeek(new Date());
  };

  // 이벤트 핸들러들
  const handleAssignmentClick = (assignment: ScheduleAssignment) => {
    console.log("배정 클릭:", assignment);
    // TODO: 배정 상세 보기 또는 편집 다이얼로그 열기
  };

  const handleUserClick = (userId: string, date: string) => {
    console.log("사용자 클릭:", userId, date);
    // 자동 배정 로직 제거 - 사용자가 수동으로 선택해야 함
  };

  const handleAvailabilityToggle = (
    userId: string,
    date: string,
    isUnavailable: boolean
  ) => {
    console.log("출근 불가 토글:", userId, date, isUnavailable);
    // TODO: 출근 불가 상태 변경 API 호출
  };

  // 日付フォーマット
  const formatDate = (date: Date) => {
    const dateLocale = dateLocales[currentLocale];
    return format(date, "yyyy-MM-dd", { locale: dateLocale });
  };

  const formatWeekRange = () => {
    const dateLocale = dateLocales[currentLocale];
    return `${format(weekStart, "MM/dd", { locale: dateLocale })} - ${format(
      weekEnd,
      "MM/dd",
      { locale: dateLocale }
    )}`;
  };

  const formatWeekOfMonth = () => {
    const dateLocale = dateLocales[currentLocale];
    const month = format(weekStart, "M", { locale: dateLocale });
    const week = String(getWeekOfMonth(weekStart, { weekStartsOn: 1 }));
    return t("schedule.weekOfMonth", currentLocale, { month, week });
  };

  const formatWeekRangeWithMeta = () => {
    return t("schedule.weekRangeWithMeta", currentLocale, {
      weekMeta: formatWeekOfMonth(),
      range: formatWeekRange(),
    });
  };

  const handleAutoAssign = async () => {
    if (!currentStore?.id) return;
    const from = format(weekStart, "yyyy-MM-dd");
    const to = format(weekEnd, "yyyy-MM-dd");
    setIsAutoAssigning(true);
    try {
      const res = await fetch(
        `/api/schedule/auto-assign?store_id=${currentStore.id}&from=${from}&to=${to}`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to auto assign schedules");
      }
      setAutoAssignResult({
        created: json.data?.created || 0,
        skipped: json.data?.skipped || 0,
        warnings: json.data?.warnings || [],
        unmetSegments: json.data?.unmetSegments || [],
      });
      await handleScheduleChange();
    } catch (e) {
      console.error("auto-assign error", e);
      toast({
        title: t("common.error", currentLocale),
        description: t("schedule.autoAssignError", currentLocale),
        variant: "destructive",
      });
    } finally {
      setIsAutoAssigning(false);
    }
  };

  const handleDeleteCurrentWeek = async () => {
    if (!currentStore?.id) return;

    setIsDeletingWeek(true);
    const from = format(weekStart, "yyyy-MM-dd");
    const to = format(weekEnd, "yyyy-MM-dd");

    try {
      const res = await fetch(
        `/api/schedule/assignments?store_id=${currentStore.id}&from=${from}&to=${to}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to delete week schedules");
      }

      toast({
        title: t("schedule.deleteWeekSuccess", currentLocale, {
          count: json.data?.deleted ?? 0,
        }),
      });
      setShowDeleteWeekDialog(false);
      await handleScheduleChange();
    } catch (error) {
      console.error("delete week schedules error", error);
      toast({
        title: t("common.error", currentLocale),
        description: t("schedule.deleteWeekError", currentLocale),
        variant: "destructive",
      });
    } finally {
      setIsDeletingWeek(false);
    }
  };

  if (!currentStore) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">
              {t("schedule.noStoreSelected", currentLocale)}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      {/* Responsive Header */}
      <ResponsiveHeader
        userEmail={user?.email}
        currentStoreRole={currentUserRole as UserRole}
        locale={locale as string}
        onLogout={handleLogout}
      />

      <div className="container mx-auto p-4 md:p-6 space-y-4 md:space-y-6">
        {/* Page Title & Actions */}
        <div className="flex flex-col gap-3 md:gap-4">
          <div className="flex items-center gap-2 md:gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/${locale}/dashboard`)}
              className="flex items-center gap-2 min-h-[44px] touch-manipulation"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{t("common.back", currentLocale)}</span>
            </Button>
            <div className="flex-1">
              <h1 className="text-xl md:text-3xl font-bold">
                {t("schedule.title", currentLocale)}
              </h1>
              <p className="text-xs md:text-sm text-muted-foreground">
                {currentStore.name}
              </p>
            </div>
          </div>

          {/* Action Buttons - Mobile optimized */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="md:hidden flex-1">
              <StoreSwitcher />
            </div>
            {canManage && (
              <Button
                variant="default"
                size="sm"
                onClick={handleAutoAssign}
                disabled={isAutoAssigning}
                className="min-h-[44px] touch-manipulation flex-1 md:flex-none"
              >
                {isAutoAssigning && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isAutoAssigning
                  ? t("schedule.processing", currentLocale)
                  : t("schedule.autoAssign", currentLocale)}
              </Button>
            )}
            {canManage && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setShowDeleteWeekDialog(true)}
                disabled={assignments.length === 0 || loading}
                className="min-h-[44px] touch-manipulation flex-1 md:flex-none"
              >
                <Trash2 className="mr-1 h-4 w-4" />
                {t("schedule.deleteWeek", currentLocale)}
              </Button>
            )}
            <div className="flex-1 md:flex-none">
              <ScheduleExporter
                storeId={currentStore.id}
                from={format(weekStart, "yyyy-MM-dd")}
                to={format(weekEnd, "yyyy-MM-dd")}
                locale={currentLocale}
                canExportAll={canManage}
                assignments={assignments}
                userAvailabilities={userAvailabilities}
                currentWeek={currentWeek}
                storeUsers={storeUsers}
                crossStoreAssignments={crossStoreAssignments}
                storeName={currentStore.name}
                businessHours={businessHours}
              />
            </div>
          </div>
        </div>

        {/* Main Content - Tabs */}
        <Tabs
          value={viewMode}
          onValueChange={(value) => setViewMode(value as "week" | "month")}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger
              value="week"
              className="flex items-center gap-2 min-h-[44px] touch-manipulation"
            >
              <Calendar className="h-4 w-4" />
              <span className="text-xs md:text-sm">
                {t("schedule.weekView", currentLocale)}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="month"
              className="flex items-center gap-2 min-h-[44px] touch-manipulation"
            >
              <Calendar className="h-4 w-4" />
              <span className="text-xs md:text-sm">
                {t("schedule.monthView", currentLocale)}
              </span>
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="week"
            className="space-y-2 md:space-y-4 mt-4 relative"
          >
            <div id="week-grid-export-target">
              <WeekGrid
                storeId={currentStore.id}
                currentWeek={currentWeek}
                locale={currentLocale}
              assignments={assignments}
              userAvailabilities={userAvailabilities}
              storeUsers={storeUsers}
              crossStoreAssignments={crossStoreAssignments}
              onAssignmentClick={handleAssignmentClick}
                onUserClick={handleUserClick}
                onAvailabilityToggle={handleAvailabilityToggle}
                onScheduleChange={handleScheduleChange}
                onLoadingChange={setWeekGridLoading}
                onGoToPreviousWeek={goToPreviousWeek}
                onGoToCurrentWeek={goToCurrentWeek}
                onGoToNextWeek={goToNextWeek}
                onSelectWeek={setCurrentWeek}
                isWeekNavigationLoading={loading}
                canManage={canManage}
                coverageDays={canManage ? coverageDays : []}
                coverageLoadError={canManage && coverageLoadError}
              />
            </div>
            {(loading || weekGridLoading) && (
              <div className="absolute inset-0 bg-background/70 backdrop-blur-[1px] flex items-center justify-center rounded-md z-10">
                <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t("common.loading", currentLocale)}</span>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent
            value="month"
            className="space-y-2 md:space-y-4 mt-4 relative"
          >
            <UserAvailabilityCalendar
              storeId={currentStore.id}
              locale={currentLocale}
              canManage={canManage}
              storeUsers={storeUsers}
              onAvailabilityChange={(date, isUnavailable, reason) => {
                console.log(
                  "출근 불가 상태 변경:",
                  date,
                  isUnavailable,
                  reason
                );
                // 데이터 새로고침
                loadScheduleData();
              }}
            />
            {loading && (
              <div className="absolute inset-0 bg-background/70 backdrop-blur-[1px] flex items-center justify-center rounded-md z-10">
                <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t("common.loading", currentLocale)}</span>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Work Items Warning Modal */}
        <Dialog open={showWorkItemsModal} onOpenChange={setShowWorkItemsModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-500" />
              {t("schedule.noWorkItemsTitle", currentLocale)}
            </DialogTitle>
            <DialogDescription>
              {t("schedule.noWorkItemsDescription", currentLocale)}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              {t("schedule.noWorkItemsMessage", currentLocale)}
            </p>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setShowWorkItemsModal(false)}
              className="w-full sm:w-auto min-h-[44px] touch-manipulation"
            >
              {t("common.cancel", currentLocale)}
            </Button>
            <Button
              onClick={() => {
                if (currentStore?.id) {
                  router.push(
                    `/${locale}/stores/${currentStore.id}/edit?tab=workItems`
                  );
                  setShowWorkItemsModal(false);
                }
              }}
              className="w-full sm:w-auto min-h-[44px] touch-manipulation"
            >
              {t("schedule.goToWorkItems", currentLocale)}
            </Button>
          </DialogFooter>
        </DialogContent>
        </Dialog>

        <Dialog
          open={showDeleteWeekDialog}
          onOpenChange={setShowDeleteWeekDialog}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                {t("schedule.deleteWeekConfirmTitle", currentLocale)}
              </DialogTitle>
              <DialogDescription>
                {t("schedule.deleteWeekConfirmDescription", currentLocale, {
                  week: formatWeekRangeWithMeta(),
                  count: assignments.length,
                })}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteWeekDialog(false)}
                disabled={isDeletingWeek}
                className="w-full sm:w-auto min-h-[44px] touch-manipulation"
              >
                {t("common.cancel", currentLocale)}
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteCurrentWeek}
                disabled={isDeletingWeek}
                className="w-full sm:w-auto min-h-[44px] touch-manipulation"
              >
                {isDeletingWeek
                  ? t("schedule.processing", currentLocale)
                  : t("schedule.deleteWeekConfirm", currentLocale)}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AutoAssignResultDialog
          result={autoAssignResult}
          locale={currentLocale}
          onClose={() => setAutoAssignResult(null)}
        />
      </div>
    </>
  );
}
