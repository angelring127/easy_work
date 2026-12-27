/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V4
 * component: schedule coverage warning · genre: modern-minimal · theme: Workeasy locked
 * states: default · hover · focus · active · disabled · loading · error · success
 * contrast: pass (40–41) · mobile: pass (34, 49, 50–57)
 */
"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Users,
  User,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Loader2,
  ArrowDownToLine,
  ArrowUpFromLine,
  X,
  Settings2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { editedShiftTimes, shiftInputTime } from "@/lib/schedule/employee-schedule";
import { RoleBadge } from "@/components/auth/role-badge";
import { AssignmentSheet } from "@/components/schedule/assignment-sheet";
import { WeekSelectionCalendar } from "@/components/schedule/week-selection-calendar";
import {
  UserWorkPreferencesEditor,
  type UserWorkPreferencesSaveSummary,
} from "@/components/users/user-work-preferences-editor";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMediaQuery } from "@/hooks/use-media-query";
import { t, type Locale } from "@/lib/i18n";
import { CrossStoreAssignment } from "@/lib/supabase/types";
import type { DashboardDaySummary } from "@/lib/dashboard/overview";
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  addMinutes,
  setHours,
  setMinutes,
  addWeeks,
  subWeeks,
  differenceInDays,
  getWeekOfMonth,
} from "date-fns";
import { ko, enUS, ja } from "date-fns/locale";

// 日付フォーマット用 로케일 매핑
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
  unpaidBreakMin?: number;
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

interface WeekGridProps {
  storeId: string;
  currentWeek: Date;
  locale: Locale;
  assignments: ScheduleAssignment[];
  userAvailabilities: UserAvailability[];
  storeUsers?: Array<{
    id: string;
    name: string;
    email: string;
    roles: string[];
    authUserId?: string | null;
    status?: string;
    deleted_at?: string | null;
  }>;
  crossStoreAssignments?: CrossStoreAssignment[];
  onAssignmentClick?: (assignment: ScheduleAssignment) => void;
  onUserClick?: (userId: string, date: string) => void;
  onAvailabilityToggle?: (
    userId: string,
    date: string,
    isUnavailable: boolean
  ) => void;
  onScheduleChange?: () => void; // 스케줄 변경 시 콜백
  onLoadingChange?: (isLoading: boolean) => void;
  onGoToPreviousWeek?: () => void;
  onGoToCurrentWeek?: () => void;
  onGoToNextWeek?: () => void;
  onSelectWeek?: (date: Date) => void;
  isWeekNavigationLoading?: boolean;
  canManage?: boolean;
  currentAuthUserId?: string;
  coverageDays?: DashboardDaySummary[];
  coverageLoadError?: boolean;
}

export function WeekGrid({
  storeId,
  currentWeek,
  locale,
  assignments,
  userAvailabilities,
  storeUsers = [],
  crossStoreAssignments = [],
  onAssignmentClick,
  onUserClick,
  onAvailabilityToggle,
  onScheduleChange,
  onLoadingChange,
  onGoToPreviousWeek,
  onGoToCurrentWeek,
  onGoToNextWeek,
  onSelectWeek,
  isWeekNavigationLoading = false,
  canManage = false,
  currentAuthUserId,
  coverageDays = [],
  coverageLoadError = false,
}: WeekGridProps) {
  const [loading, setLoading] = useState(false);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [shiftBoundaryTimeMin, setShiftBoundaryTimeMin] = useState<number>(720); // 기본값: 12:00
  const [maxMorningStaff, setMaxMorningStaff] = useState<number>(0); // 0 = 제한 없음
  const [maxAfternoonStaff, setMaxAfternoonStaff] = useState<number>(0); // 0 = 제한 없음
  const [selectedCell, setSelectedCell] = useState<{
    userId: string;
    date: string;
  } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalCell, setModalCell] = useState<{
    userId: string;
    date: string;
    userName: string;
  } | null>(null);
  const [workItems, setWorkItems] = useState<
    Array<{
      id: string;
      name: string;
      start_min: number;
      end_min: number;
      unpaid_break_min?: number;
    }>
  >([]);
  const [selectedWorkItem, setSelectedWorkItem] = useState<string>("");
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [isModalDifficultLoading, setIsModalDifficultLoading] =
    useState(false);
  const [modalDifficultWeekdays, setModalDifficultWeekdays] = useState<
    Set<number>
  >(new Set());
  const [modalError, setModalError] = useState<string | null>(null);
  const [showTransferMode, setShowTransferMode] = useState(false);

  async function saveEmployeeShift(
    assignmentId: string,
    changes: { status: "CONFIRMED" } | { start_time?: string; end_time?: string },
  ) {
    setIsModalLoading(true);
    setModalError(null);
    try {
      const response = await fetch(`/api/schedule/assignments/${assignmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      if (!response.ok) {
        setModalError(t(response.status === 409 ? "mySchedule.conflict" : "mySchedule.editError", locale));
        return;
      }
      onScheduleChange?.();
      setIsModalOpen(false);
    } catch {
      setModalError(t("mySchedule.editError", locale));
    } finally {
      setIsModalLoading(false);
    }
  }

  const [selectedTransferUserId, setSelectedTransferUserId] =
    useState<string>("");
  const [showWarningDialog, setShowWarningDialog] = useState(false);
  const [warningData, setWarningData] = useState<{
    type:
      | "DESIRED_HOURS"
      | "DIFFICULT_DAY"
      | "MAX_STAFF"
      | "TRANSFER_DESIRED_HOURS"
      | "TRANSFER_DIFFICULT_DAY"
      | "UNAVAILABLE"
      | "MULTI_DAY"
      | "CROSS_STORE_CONFLICT";
    userName: string;
    blocking?: boolean;
    // DESIRED_HOURS, TRANSFER_DESIRED_HOURS용
    currentHours?: number;
    desiredHours?: number;
    newHours?: number;
    totalHours?: number;
    // DIFFICULT_DAY, TRANSFER_DIFFICULT_DAY용
    difficultDayName?: string;
    weekday?: number;
    // MAX_STAFF용
    shiftType?: "morning" | "afternoon";
    currentStaff?: number;
    maxStaff?: number;
    // UNAVAILABLE용
    date?: string;
    reason?: string;
    conflicts?: CrossStoreAssignment[];
    // MULTI_DAY용
    multiDayWarnings?: Array<{
      date: string;
      warnings: Array<{
        type:
          | "DESIRED_HOURS"
          | "DIFFICULT_DAY"
          | "MAX_STAFF"
          | "UNAVAILABLE"
          | "CROSS_STORE_CONFLICT";
        data: any;
      }>;
    }>;
  } | null>(null);
  const [pendingScheduleData, setPendingScheduleData] = useState<{
    requestData: any;
    existingAssignment: ScheduleAssignment | undefined;
  } | null>(null);
  const [isMultiDayModalOpen, setIsMultiDayModalOpen] = useState(false);
  const [isUserDetailModalOpen, setIsUserDetailModalOpen] = useState(false);
  const [multiDayModalUser, setMultiDayModalUser] = useState<{
    userId: string;
    userName: string;
  } | null>(null);
  const [selectedDays, setSelectedDays] = useState<Set<string>>(new Set());
  const [multiDayWarnings, setMultiDayWarnings] = useState<
    Array<{
      date: string;
      warnings: Array<{
        type:
          | "DESIRED_HOURS"
          | "DIFFICULT_DAY"
          | "MAX_STAFF"
          | "UNAVAILABLE"
          | "CROSS_STORE_CONFLICT";
        data: any;
      }>;
    }>
  >([]);
  const [userDifficultDays, setUserDifficultDays] = useState<
    Map<string, Set<number>>
  >(new Map());
  const [userPreferredDays, setUserPreferredDays] = useState<
    Map<string, Set<number>>
  >(new Map());
  const [isDifficultDaysLoading, setIsDifficultDaysLoading] = useState(false);
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [weekPickerOpen, setWeekPickerOpen] = useState(false);
  const [pendingWeekValue, setPendingWeekValue] = useState("");
  const [copyWarningDialogOpen, setCopyWarningDialogOpen] = useState(false);
  const [selectedSourceWeek, setSelectedSourceWeek] = useState<Date | null>(
    null
  );
  const [isCopying, setIsCopying] = useState(false);
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [applyWarningDialogOpen, setApplyWarningDialogOpen] = useState(false);
  const [selectedTargetWeeks, setSelectedTargetWeeks] = useState<Date[]>([]);
  const [isApplyingSchedule, setIsApplyingSchedule] = useState(false);
  const [sourceWeekPreviewAssignments, setSourceWeekPreviewAssignments] =
    useState<ScheduleAssignment[]>([]);
  const [sourceWeekPreviewLoading, setSourceWeekPreviewLoading] =
    useState(false);
  const [sourceWeekPreviewError, setSourceWeekPreviewError] = useState<
    string | null
  >(null);
  const [isWeekdayPreferenceModalOpen, setIsWeekdayPreferenceModalOpen] =
    useState(false);
  const [isWeekdayPreferenceLoading, setIsWeekdayPreferenceLoading] =
    useState(false);
  const [isWeekdayPreferenceSaving, setIsWeekdayPreferenceSaving] =
    useState(false);
  const [selectedCoverageDay, setSelectedCoverageDay] =
    useState<DashboardDaySummary | null>(null);
  const [weekdayPreferenceUser, setWeekdayPreferenceUser] = useState<{
    userId: string;
    userName: string;
  } | null>(null);
  const [preferredWeekdays, setPreferredWeekdays] = useState<Set<number>>(
    new Set()
  );
  const [difficultWeekdays, setDifficultWeekdays] = useState<Set<number>>(
    new Set()
  );
  const isMobile = useMediaQuery("(max-width: 768px)");
  const { toast } = useToast();
  const toMessage = (v: unknown) =>
    typeof v === "string"
      ? v
      : (() => {
          try {
            return JSON.stringify(v);
          } catch {
            return String(v);
          }
        })();

  // 週の日付 범위 계산
  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 }); // 월요일 시작
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
  const hasCurrentWeekSchedule = assignments.some(
    (assignment) => assignment.status === "ASSIGNED"
  );
  const coverageByDate = useMemo(
    () => new Map(coverageDays.map((day) => [day.date, day])),
    [coverageDays]
  );

  // 현재 주 범위의 날짜 문자열 (로컬 시간대 기준으로 계산)
  const weekStartStr = useMemo(
    () => format(weekStart, "yyyy-MM-dd"),
    [weekStart]
  );
  const weekEndStr = useMemo(() => format(weekEnd, "yyyy-MM-dd"), [weekEnd]);

  // 현재 주 범위 내의 스케줄만 필터링 (핵심 수정)
  const filteredAssignments = useMemo(() => {
    const filtered = assignments.filter((a) => {
      const isInCurrentWeek = a.date >= weekStartStr && a.date <= weekEndStr;
      return isInCurrentWeek;
    });

    // 디버깅 로그 (개발 모드에서만)
    if (
      process.env.NODE_ENV === "development" &&
      filtered.length !== assignments.length
    ) {
      console.log("스케줄 필터링:", {
        원본개수: assignments.length,
        필터링개수: filtered.length,
        weekStartStr,
        weekEndStr,
        제외된날짜들: assignments
          .filter((a) => a.date < weekStartStr || a.date > weekEndStr)
          .map((a) => a.date),
      });
    }

    return filtered;
  }, [assignments, weekStartStr, weekEndStr]);

  // 매장 정보 및 영업 시간 조회
  useEffect(() => {
    const fetchStoreData = async () => {
      try {
        setLoading(true);

        // 매장 정보 조회 (shift_boundary_time_min, max_morning_staff, max_afternoon_staff 포함)
        const storeResponse = await fetch(`/api/stores/${storeId}`);
        const storeData = await storeResponse.json();
        if (storeData.success && storeData.data) {
          setShiftBoundaryTimeMin(
            storeData.data.shift_boundary_time_min ?? 720
          );
          setMaxMorningStaff(storeData.data.max_morning_staff ?? 0);
          setMaxAfternoonStaff(storeData.data.max_afternoon_staff ?? 0);
        }

        // 영업 시간 조회
        const response = await fetch(
          `/api/store-business-hours?store_id=${storeId}`
        );
        const data = await response.json();

        if (data.success && data.data && data.data.length > 0) {
          setBusinessHours(data.data);
        } else {
          // 영업 시간이 없을 경우 기본값 설정
          const defaultHours: BusinessHour[] = [
            {
              id: "",
              store_id: storeId,
              weekday: 0,
              open_min: 540,
              close_min: 1320,
            },
            {
              id: "",
              store_id: storeId,
              weekday: 1,
              open_min: 540,
              close_min: 1320,
            },
            {
              id: "",
              store_id: storeId,
              weekday: 2,
              open_min: 540,
              close_min: 1320,
            },
            {
              id: "",
              store_id: storeId,
              weekday: 3,
              open_min: 540,
              close_min: 1320,
            },
            {
              id: "",
              store_id: storeId,
              weekday: 4,
              open_min: 540,
              close_min: 1320,
            },
            {
              id: "",
              store_id: storeId,
              weekday: 5,
              open_min: 540,
              close_min: 1320,
            },
            {
              id: "",
              store_id: storeId,
              weekday: 6,
              open_min: 540,
              close_min: 1320,
            },
          ];
          setBusinessHours(defaultHours);
        }
      } catch (error) {
        console.error("❌ 영업 시간 조회 실패:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchWorkItems = async () => {
      if (!storeId) return;

      try {
        const response = await fetch(`/api/work-items?store_id=${storeId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setWorkItems(data.data || []);
          }
        }
      } catch (error) {
        console.error("근무 항목 조회 오류:", error);
      }
    };

    if (storeId) {
      fetchStoreData();
      fetchWorkItems();
    }
  }, [storeId]);

  // 사용자 목록 추출 (매장 사용자 우선, 배정/출근불가 사용자 추가)
  const allUserIds = new Set([
    ...storeUsers.map((u) => u.id),
    ...filteredAssignments.map((a) => a.userId),
    ...userAvailabilities.map((a) => a.userId),
  ]);

  const users = Array.from(allUserIds)
    .map((userId) => {
      // 매장 사용자 정보 우선 사용
      const storeUser = storeUsers.find((u) => u.id === userId);
      if (storeUser) {
        // 비활성화되거나 삭제된 유저 필터링
        if (storeUser.status === "INACTIVE" || storeUser.deleted_at) {
          return null;
        }

        return {
          id: userId,
          name: storeUser.name,
          roles: storeUser.roles,
          authUserId: storeUser.authUserId || null,
        };
      }

      // 배정/출근불가에서 사용자 정보 추출
      const assignment = filteredAssignments.find((a) => a.userId === userId);
      const availability = userAvailabilities.find((a) => a.userId === userId);
      const userName = assignment?.userName || availability?.userName || "";

      // Unknown User는 필터링
      if (!userName || userName === "Unknown User") {
        return null;
      }

      return {
        id: userId,
        name: userName,
        roles: assignment?.userRoles || [],
        authUserId: null,
      };
    })
    .filter((user) => user !== null)
  .sort((a, b) => {
      // 이름순 정렬 (export와 동일한 순서)
      return a.name.localeCompare(b.name);
    }) as Array<{
    id: string;
    name: string;
    roles: string[];
    authUserId: string | null;
  }>;

  const userIdsKey = useMemo(
    () => users.map((u) => u.id).sort().join(","),
    [users]
  );

  // 사용자별 difficult days 조회
  useEffect(() => {
    let isCancelled = false;

    const fetchUserDifficultDays = async () => {
      if (!storeId || users.length === 0) {
        if (!isCancelled) {
          setUserDifficultDays(new Map());
          setUserPreferredDays(new Map());
          setIsDifficultDaysLoading(false);
        }
        return;
      }

      if (!isCancelled) {
        setIsDifficultDaysLoading(true);
      }
      const difficultDaysMap = new Map<string, Set<number>>();
      const preferredDaysMap = new Map<string, Set<number>>();

      await Promise.all(
        users.map(async (user) => {
          try {
            const response = await fetch(
              `/api/stores/${storeId}/users/${user.id}`
            );
            const result = await response.json();

            if (result.success && result.data?.preferredWeekdays) {
              const difficultDays = new Set<number>();
              const preferredDays = new Set<number>();
              result.data.preferredWeekdays.forEach(
                (pw: { weekday: number; is_preferred: boolean }) => {
                  if (pw.is_preferred) {
                    difficultDays.add(pw.weekday);
                  } else {
                    preferredDays.add(pw.weekday);
                  }
                }
              );

              // API 응답 ID와 그리드 ID가 다를 수 있어 둘 다 매핑
              const resolvedUserId =
                typeof result.data.id === "string" ? result.data.id : null;
              difficultDaysMap.set(user.id, difficultDays);
              preferredDaysMap.set(user.id, preferredDays);
              if (resolvedUserId && resolvedUserId !== user.id) {
                difficultDaysMap.set(resolvedUserId, difficultDays);
                preferredDaysMap.set(resolvedUserId, preferredDays);
              }
            }
          } catch (error) {
            console.error(
              `사용자 ${user.id}의 difficult days 조회 오류:`,
              error
            );
          }
        })
      );

      if (!isCancelled) {
        setUserDifficultDays(difficultDaysMap);
        setUserPreferredDays(preferredDaysMap);
        setIsDifficultDaysLoading(false);
      }
    };

    fetchUserDifficultDays();
    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, userIdsKey]);

  // 특정 사용자의 특정 날짜 출근 불가 상태 조회
  const getAvailabilityForUserDate = (
    userId: string,
    date: string
  ): UserAvailability | null => {
    return userAvailabilities.find(
      (a) => a.userId === userId && a.date === date
    ) || null;
  };

  // 시간 포맷팅
  const formatTime = (time: string): string => {
    return time.substring(0, 5); // HH:mm 형식으로 변환
  };

  const formatMobileUserName = (name: string): string => {
    return name.length > 8 ? `${name.slice(0, 8)}…` : name;
  };

  const getDateKey = (date: Date): string => {
    return format(date, "yyyy-MM-dd");
  };

  const isCountedAssignment = (status: ScheduleAssignment["status"]): boolean => {
    return status === "ASSIGNED" || status === "CONFIRMED";
  };

  const parseLocalDate = (date: string): Date => {
    const [year, month, day] = date.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const getLocalWeekday = (date: string): number => {
    return parseLocalDate(date).getDay();
  };

  const weekdayOptions = [
    { weekday: 0, label: t("user.weekdays.sunday", locale) },
    { weekday: 1, label: t("user.weekdays.monday", locale) },
    { weekday: 2, label: t("user.weekdays.tuesday", locale) },
    { weekday: 3, label: t("user.weekdays.wednesday", locale) },
    { weekday: 4, label: t("user.weekdays.thursday", locale) },
    { weekday: 5, label: t("user.weekdays.friday", locale) },
    { weekday: 6, label: t("user.weekdays.saturday", locale) },
  ];

  // 역할 이니셜 변환
  const getRoleInitial = (role: string): string => {
    const roleMap: Record<string, string> = {
      MASTER: "M",
      SUB_MANAGER: "S",
      PART_TIMER: "P",
    };
    return roleMap[role] || role.charAt(0).toUpperCase();
  };

  // 분을 시간:분 형식으로 변환
  const formatTimeFromMinutes = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}`;
  };

  const parseTimeToMinutes = (time: string): number => {
    return (
      parseInt(time.split(":")[0]) * 60 + parseInt(time.split(":")[1])
    );
  };

  const normalizeRange = (startTime: string, endTime: string) => {
    const startMin = parseTimeToMinutes(startTime);
    let endMin = parseTimeToMinutes(endTime);

    if (endMin <= startMin) {
      endMin += 24 * 60;
    }

    return { startMin, endMin };
  };

  const hasTimeOverlap = (
    startA: string,
    endA: string,
    startB: string,
    endB: string
  ) => {
    const rangeA = normalizeRange(startA, endA);
    const rangeB = normalizeRange(startB, endB);

    return rangeA.startMin < rangeB.endMin && rangeB.startMin < rangeA.endMin;
  };

  const getCrossStoreAssignmentsForUserDate = (
    authUserId: string | null | undefined,
    date: string
  ) => {
    if (!authUserId) {
      return [];
    }

    return crossStoreAssignments.filter(
      (assignment) =>
        assignment.authUserId === authUserId && assignment.date === date
    );
  };

  const getCrossStoreConflictsForUserDate = (
    authUserId: string | null | undefined,
    date: string,
    startTime: string,
    endTime: string
  ) => {
    return getCrossStoreAssignmentsForUserDate(authUserId, date).filter(
      (assignment) =>
        hasTimeOverlap(startTime, endTime, assignment.startTime, assignment.endTime)
    );
  };

  const calculatePaidMinutes = (
    startTime: string,
    endTime: string,
    unpaidBreakMin = 0
  ): number => {
    const startMin = parseTimeToMinutes(startTime);
    let endMin = parseTimeToMinutes(endTime);

    if (endMin <= startMin) {
      endMin += 24 * 60;
    }

    const workMinutes = endMin - startMin;

    // Historical work items may contain an invalid break that equals/exceeds
    // the full shift length. In that case, fall back to gross minutes so the
    // scheduled shift still contributes to weekly totals instead of showing 0h.
    if (unpaidBreakMin >= workMinutes) {
      return workMinutes;
    }

    return workMinutes - unpaidBreakMin;
  };

  // 날짜 포맷팅
  const formatDate = (date: Date): string => {
    const dateLocale = dateLocales[locale];
    return format(date, "MM/dd", { locale: dateLocale });
  };

  const formatWeekOfMonth = (date: Date): string => {
    const dateLocale = dateLocales[locale];
    const month = format(date, "M", { locale: dateLocale });
    const week = String(getWeekOfMonth(date, { weekStartsOn: 1 }));
    return t("schedule.weekOfMonth", locale, { month, week });
  };

  const formatWeekRangeWithMeta = (start: Date, end: Date): string => {
    const dateLocale = dateLocales[locale];
    const range = `${format(start, "MM/dd", { locale: dateLocale })} - ${format(
      end,
      "MM/dd",
      { locale: dateLocale }
    )}`;
    return t("schedule.weekRangeWithMeta", locale, {
      weekMeta: formatWeekOfMonth(start),
      range,
    });
  };

  // 오전/오후 인원수 계산
  const getShiftCounts = (
    date: Date
  ): { morning: number; afternoon: number } => {
    const dayStr = getDateKey(date);
    const dayAssignments = filteredAssignments.filter(
      (a) => a.date === dayStr && isCountedAssignment(a.status)
    );

    let morningCount = 0;
    let afternoonCount = 0;

    // 각 배정에 대해 오전/오후 카운트
    dayAssignments.forEach((assignment) => {
      const startMin =
        parseInt(assignment.startTime.split(":")[0]) * 60 +
        parseInt(assignment.startTime.split(":")[1]);
      const endMin =
        parseInt(assignment.endTime.split(":")[0]) * 60 +
        parseInt(assignment.endTime.split(":")[1]);

      // 오전 시간대에 근무하는 경우 (시작 시간이 구분 시간 이전)
      if (startMin < shiftBoundaryTimeMin) {
        morningCount++;
      }

      // 오후 시간대에 근무하는 경우 (종료 시간이 구분 시간 이후)
      if (endMin > shiftBoundaryTimeMin) {
        afternoonCount++;
      }
    });

    return { morning: morningCount, afternoon: afternoonCount };
  };

  // 사용자의 총 스케줄 시간 계산 (Unpaid Break 제외)
  // 현재 주의 스케줄만 계산 (filteredAssignments 사용)
  const getUserTotalHours = (
    userId: string,
    includeNewAssignment?: {
      startTime: string;
      endTime: string;
      unpaidBreakMin?: number;
    }
  ): number => {
    // filteredAssignments는 이미 현재 주 범위로 필터링됨
    const userAssignments = filteredAssignments.filter(
      (a) => a.userId === userId && isCountedAssignment(a.status)
    );

    let totalMinutes = 0;
    userAssignments.forEach((assignment) => {
      totalMinutes += calculatePaidMinutes(
        assignment.startTime,
        assignment.endTime,
        assignment.unpaidBreakMin || 0
      );
    });

    // 새 스케줄 포함 계산
    if (includeNewAssignment) {
      totalMinutes += calculatePaidMinutes(
        includeNewAssignment.startTime,
        includeNewAssignment.endTime,
        includeNewAssignment.unpaidBreakMin || 0
      );
    }

    return Math.round((totalMinutes / 60) * 10) / 10; // 소수점 첫째자리까지
  };

  // 요일 포맷팅
  const formatWeekday = (date: Date): string => {
    const dateLocale = dateLocales[locale];
    return format(date, "EEE", { locale: dateLocale });
  };

  // 셀 클릭 핸들러
  const handleCellClick = (userId: string, date: string) => {
    const user = users.find((u) => u.id === userId);
    if (user) {
      setModalCell({ userId, date, userName: user.name });
      setSelectedWorkItem(""); // 항상 선택 초기화
      setModalError(null);
      setShowTransferMode(false);
      setSelectedTransferUserId("");
      setIsModalOpen(true);
    }
    setSelectedCell({ userId, date });
    onUserClick?.(userId, date);
  };

  useEffect(() => {
    let isCancelled = false;

    const loadModalDifficultWeekdays = async () => {
      if (!isModalOpen || !modalCell || !storeId) {
        if (!isCancelled) {
          setModalDifficultWeekdays(new Set());
          setIsModalDifficultLoading(false);
        }
        return;
      }

      if (!isCancelled) {
        setIsModalDifficultLoading(true);
      }

      try {
        const response = await fetch(
          `/api/stores/${storeId}/users/${modalCell.userId}`
        );
        const result = await response.json();

        const difficultDays = new Set<number>();
        if (response.ok && result.success && result.data?.preferredWeekdays) {
          result.data.preferredWeekdays.forEach(
            (pw: { weekday: number; is_preferred: boolean }) => {
              if (pw.is_preferred) {
                difficultDays.add(pw.weekday);
              }
            }
          );
        }

        if (!isCancelled) {
          setModalDifficultWeekdays(difficultDays);
          setIsModalDifficultLoading(false);
        }
      } catch (error) {
        console.error("모달 요일 출근 불가 조회 오류:", error);
        if (!isCancelled) {
          setModalDifficultWeekdays(new Set());
          setIsModalDifficultLoading(false);
        }
      }
    };

    loadModalDifficultWeekdays();
    return () => {
      isCancelled = true;
    };
  }, [isModalOpen, modalCell, storeId]);

  // 유저명 클릭 핸들러 (복수 요일 선택 모달)
  const handleUserNameClick = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (user && canManage) {
      setIsUserDetailModalOpen(false);
      setMultiDayModalUser({ userId, userName: user.name });
      setSelectedDays(new Set());
      setMultiDayWarnings([]);
      setIsMultiDayModalOpen(true);
    }
  };

  const syncUserWeekdayPreferenceMaps = ({
    userId,
    preferredWeekdays,
  }: Pick<UserWorkPreferencesSaveSummary, "userId" | "preferredWeekdays">) => {
    const nextDifficult = new Set<number>();
    const nextPreferred = new Set<number>();

    preferredWeekdays.forEach((item) => {
      if (item.is_preferred) {
        nextDifficult.add(item.weekday);
      } else {
        nextPreferred.add(item.weekday);
      }
    });

    setUserDifficultDays((prev) => {
      const next = new Map(prev);
      next.set(userId, nextDifficult);
      return next;
    });
    setUserPreferredDays((prev) => {
      const next = new Map(prev);
      next.set(userId, nextPreferred);
      return next;
    });
  };

  const openWeekdayPreferenceModal = async () => {
    if (!multiDayModalUser) return;

    setIsWeekdayPreferenceLoading(true);
    try {
      const response = await fetch(
        `/api/stores/${storeId}/users/${multiDayModalUser.userId}`
      );
      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.error || "failed_to_load_user_preferences");
      }

      const weekdays = result.data.preferredWeekdays || [];
      const nextDifficult = new Set<number>();
      const nextPreferred = new Set<number>();

      weekdays.forEach((item: { weekday: number; is_preferred: boolean }) => {
        if (item.is_preferred) {
          nextDifficult.add(item.weekday);
        } else {
          nextPreferred.add(item.weekday);
        }
      });

      setDifficultWeekdays(nextDifficult);
      setPreferredWeekdays(nextPreferred);
      setWeekdayPreferenceUser(multiDayModalUser);
      setIsWeekdayPreferenceModalOpen(true);
    } catch (error) {
      console.error("요일 선호 정보 조회 오류:", error);
      toast({
        title: t("common.error", locale),
        description: t("schedule.weekdayPreferences.loadError", locale),
        variant: "destructive",
      });
    } finally {
      setIsWeekdayPreferenceLoading(false);
    }
  };

  const handlePreferredDayToggle = (weekday: number, checked: boolean) => {
    setPreferredWeekdays((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(weekday);
      } else {
        next.delete(weekday);
      }
      return next;
    });

    if (checked) {
      setDifficultWeekdays((prev) => {
        const next = new Set(prev);
        next.delete(weekday);
        return next;
      });
    }
  };

  const handleDifficultDayToggle = (weekday: number, checked: boolean) => {
    setDifficultWeekdays((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(weekday);
      } else {
        next.delete(weekday);
      }
      return next;
    });

    if (checked) {
      setPreferredWeekdays((prev) => {
        const next = new Set(prev);
        next.delete(weekday);
        return next;
      });
    }
  };

  const saveWeekdayPreferences = async () => {
    if (!weekdayPreferenceUser) return;

    setIsWeekdayPreferenceSaving(true);
    try {
      const payload = [
        ...Array.from(difficultWeekdays).map((weekday) => ({
          weekday,
          isPreferred: true,
        })),
        ...Array.from(preferredWeekdays)
          .filter((weekday) => !difficultWeekdays.has(weekday))
          .map((weekday) => ({
            weekday,
            isPreferred: false,
          })),
      ].sort((a, b) => a.weekday - b.weekday);

      const response = await fetch(
        `/api/stores/${storeId}/users/${weekdayPreferenceUser.userId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            preferredWeekdays: payload,
          }),
        }
      );
      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "failed_to_save_user_preferences");
      }

      setUserDifficultDays((prev) => {
        const next = new Map(prev);
        next.set(weekdayPreferenceUser.userId, new Set(difficultWeekdays));
        return next;
      });
      setUserPreferredDays((prev) => {
        const next = new Map(prev);
        next.set(weekdayPreferenceUser.userId, new Set(preferredWeekdays));
        return next;
      });

      toast({
        title: t("common.success", locale),
        description: t("schedule.weekdayPreferences.saveSuccess", locale),
      });
      setIsWeekdayPreferenceModalOpen(false);
    } catch (error) {
      console.error("요일 선호 저장 오류:", error);
      toast({
        title: t("common.error", locale),
        description: t("schedule.weekdayPreferences.saveError", locale),
        variant: "destructive",
      });
    } finally {
      setIsWeekdayPreferenceSaving(false);
    }
  };

  // 출근 불가 토글 핸들러
  const handleAvailabilityToggle = (
    userId: string,
    date: string,
    isUnavailable: boolean
  ) => {
    if (canManage) {
      onAvailabilityToggle?.(userId, date, isUnavailable);
    }
  };

  // 복사 원본 주 미리보기 데이터 조회
  useEffect(() => {
    onLoadingChange?.(loading || isDifficultDaysLoading);
    return () => {
      onLoadingChange?.(false);
    };
  }, [loading, isDifficultDaysLoading, onLoadingChange]);

  useEffect(() => {
    const fetchSourceWeekPreview = async () => {
      if (!copyDialogOpen || !selectedSourceWeek || !storeId) {
        setSourceWeekPreviewAssignments([]);
        setSourceWeekPreviewError(null);
        return;
      }

      setSourceWeekPreviewLoading(true);
      setSourceWeekPreviewError(null);
      try {
        const sourceWeekStart = startOfWeek(selectedSourceWeek, {
          weekStartsOn: 1,
        });
        const sourceWeekEnd = endOfWeek(selectedSourceWeek, { weekStartsOn: 1 });
        const fromDate = format(sourceWeekStart, "yyyy-MM-dd");
        const toDate = format(sourceWeekEnd, "yyyy-MM-dd");

        const response = await fetch(
          `/api/schedule/assignments?store_id=${storeId}&from=${fromDate}&to=${toDate}`
        );
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "failed_to_load_copy_preview");
        }

        setSourceWeekPreviewAssignments(
          (result.data || []).filter(
            (assignment: ScheduleAssignment) => assignment.status === "ASSIGNED"
          )
        );
      } catch (error) {
        console.error("복사 원본 주 미리보기 조회 오류:", error);
        setSourceWeekPreviewAssignments([]);
        setSourceWeekPreviewError(t("schedule.copyPreviewLoadError", locale));
      } finally {
        setSourceWeekPreviewLoading(false);
      }
    };

    fetchSourceWeekPreview();
  }, [copyDialogOpen, selectedSourceWeek, storeId, locale]);

  const requestWeekCopy = async (sourceWeek: Date, targetWeek: Date) => {
    const response = await fetch("/api/schedule/copy-week", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        store_id: storeId,
        source_week_start: format(
          startOfWeek(sourceWeek, { weekStartsOn: 1 }),
          "yyyy-MM-dd"
        ),
        target_week_start: format(
          startOfWeek(targetWeek, { weekStartsOn: 1 }),
          "yyyy-MM-dd"
        ),
      }),
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.error || "schedule_copy_failed");
    }

    return result;
  };

  const getWeekCopyErrorMessage = (error: unknown) => {
    const message = error instanceof Error ? error.message : "";

    if (message === "No valid schedules to copy") {
      return t("schedule.copyPreviewEmpty", locale);
    }
    if (message === "Source and target weeks must be different") {
      return t("schedule.copySameWeekError", locale);
    }
    if (message === "Insufficient permissions" || message === "unauthorized") {
      return t("schedule.copyPermissionError", locale);
    }

    return t("schedule.copyError", locale);
  };

  const applyScheduleToSelectedWeeks = async () => {
    if (selectedTargetWeeks.length === 0) return;

    setIsApplyingSchedule(true);
    const failedWeeks: Date[] = [];
    let successCount = 0;

    for (const targetWeek of selectedTargetWeeks) {
      try {
        await requestWeekCopy(currentWeek, targetWeek);
        successCount += 1;
      } catch (error) {
        console.error("미래 주 스케줄 적용 오류:", {
          targetWeek: format(targetWeek, "yyyy-MM-dd"),
          error,
        });
        failedWeeks.push(targetWeek);
      }
    }

    if (successCount > 0) {
      onScheduleChange?.();
    }

    if (failedWeeks.length === 0) {
      toast({
        title: t("common.success", locale),
        description: t("schedule.applySuccess", locale, {
          count: successCount,
        }),
      });
      setApplyDialogOpen(false);
      setSelectedTargetWeeks([]);
    } else if (successCount === 0) {
      toast({
        title: t("common.error", locale),
        description: t("schedule.applyError", locale),
        variant: "destructive",
      });
      setSelectedTargetWeeks(failedWeeks);
    } else {
      toast({
        title: t("schedule.applyError", locale),
        description: t("schedule.applyPartialSuccess", locale, {
          successCount,
          failureCount: failedWeeks.length,
        }),
        variant: "destructive",
      });
      setSelectedTargetWeeks(failedWeeks);
    }

    setApplyWarningDialogOpen(false);
    setIsApplyingSchedule(false);
  };

  if ((loading || isDifficultDaysLoading) && !onLoadingChange) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {t("schedule.weekGrid", locale)}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">
              {t("common.loading", locale)}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {t("schedule.weekGrid", locale)}
            </CardTitle>
            {canManage ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedSourceWeek(subWeeks(currentWeek, 1));
                    setCopyDialogOpen(true);
                  }}
                  className="flex min-h-[44px] items-center gap-2 touch-manipulation"
                >
                  <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                  <span>{t("schedule.copyWeek", locale)}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedTargetWeeks([]);
                    setApplyDialogOpen(true);
                  }}
                  className="flex min-h-[44px] items-center gap-2 touch-manipulation"
                >
                  <ArrowUpFromLine className="h-4 w-4" aria-hidden="true" />
                  <span>{t("schedule.applyToFutureWeeks", locale)}</span>
                </Button>
              </div>
            ) : null}
          </div>
          {onGoToPreviousWeek && onGoToCurrentWeek && onGoToNextWeek && (
            <div className="flex items-center justify-between gap-2 mt-2">
              <div className="flex items-center gap-1 md:gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onGoToPreviousWeek}
                  disabled={isWeekNavigationLoading}
                  className="min-h-[44px] min-w-[44px] touch-manipulation"
                >
                  ←
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPendingWeekValue(format(weekStart, "yyyy-MM-dd"));
                    setWeekPickerOpen(true);
                  }}
                  disabled={isWeekNavigationLoading}
                  className="min-h-[44px] touch-manipulation text-xs md:text-sm"
                >
                  {t("schedule.selectWeek", locale)}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onGoToNextWeek}
                  disabled={isWeekNavigationLoading}
                  className="min-h-[44px] min-w-[44px] touch-manipulation"
                >
                  →
                </Button>
              </div>
              <div className="text-right leading-tight">
                <div className="text-sm md:text-base font-semibold">
                  {formatWeekOfMonth(weekStart)}
                </div>
                <div className="text-xs md:text-sm text-muted-foreground">
                  {formatDate(weekStart)} - {formatDate(weekEnd)}
                </div>
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent className="px-1.5 py-3 md:p-6">
          {coverageLoadError && (
            <Alert variant="destructive" className="mb-3">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>
                {t("schedule.coverageLoadErrorTitle", locale)}
              </AlertTitle>
              <AlertDescription>
                {t("schedule.coverageLoadErrorDescription", locale)}
              </AlertDescription>
            </Alert>
          )}
          <div className="overflow-x-auto -mx-1 md:mx-0">
            <div className="min-w-full px-1 md:px-0">
              {/* 헤더 행 - 날짜 */}
              <div className="grid grid-cols-[40px_repeat(7,minmax(0,1fr))] md:grid-cols-8 gap-px md:gap-1 mb-0.5 md:mb-2">
                <div className="min-w-0 md:w-auto p-px md:p-3 font-semibold text-[9px] md:text-sm text-muted-foreground bg-muted/50 border rounded-sm md:rounded-md">
                  {t("schedule.user", locale)}
                </div>
                {weekDays.map((day, index) => {
                  const dayCoverage = coverageByDate.get(getDateKey(day));
                  const warningCount = dayCoverage?.warnings.length || 0;
                  const isUnassigned = Boolean(
                    dayCoverage?.warnings.some(
                      (warning) => warning.assignedHeadcount === 0
                    )
                  );
                  const headerClassName = `min-w-0 md:w-auto p-px md:p-2 text-center border rounded-sm md:rounded-md ${
                    warningCount > 0
                      ? isUnassigned
                        ? "border-red-300 bg-red-50 text-red-950 hover:bg-red-100"
                        : "border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100"
                      : "bg-muted/50"
                  }`;
                  const content = (
                    <>
                      <div className="text-[9px] md:text-sm font-semibold">
                        {formatWeekday(day)}
                      </div>
                      <div
                        className={`text-[8px] md:text-xs ${
                          warningCount > 0
                            ? isUnassigned
                              ? "text-red-700"
                              : "text-amber-700"
                            : "text-muted-foreground"
                        }`}
                      >
                        {formatDate(day)}
                      </div>
                      {warningCount > 0 && (
                        <span className="mt-px inline-flex max-w-full items-center gap-px whitespace-nowrap rounded-sm border border-current/25 px-px py-px text-[7px] font-semibold leading-none md:mt-1 md:gap-1 md:px-1.5 md:py-1 md:text-[10px]">
                          <AlertTriangle className="h-2 w-2 shrink-0 md:h-3 md:w-3" />
                          <span className="md:hidden">{warningCount}</span>
                          <span className="hidden md:inline">
                            {t(
                              isUnassigned
                                ? "schedule.coverageUnassignedBadge"
                                : "schedule.coverageWarningBadge",
                              locale,
                              { count: warningCount }
                            )}
                          </span>
                        </span>
                      )}
                    </>
                  );

                  if (warningCount > 0 && dayCoverage) {
                    return (
                      <button
                        key={index}
                        type="button"
                        className={`${headerClassName} min-h-[44px] touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:brightness-95 disabled:cursor-not-allowed disabled:opacity-50`}
                        onClick={() => setSelectedCoverageDay(dayCoverage)}
                        disabled={isWeekNavigationLoading}
                        aria-label={t("schedule.coverageOpenDetails", locale, {
                          date: formatDate(day),
                          count: warningCount,
                        })}
                      >
                        {content}
                      </button>
                    );
                  }

                  return (
                    <div key={index} className={headerClassName}>
                      {content}
                    </div>
                  );
                })}
              </div>

              {/* 오전/오후 라벨 행 */}
              <div className="grid grid-cols-[40px_repeat(7,minmax(0,1fr))] md:grid-cols-8 gap-px md:gap-1 mb-0.5 md:mb-2">
                <div className="min-w-0 md:w-auto p-px md:p-2 text-center border rounded-sm md:rounded-md bg-muted/30">
                    <div className="flex flex-col gap-px">
                      <div className="text-[8px] md:text-xs text-blue-600 font-medium">
                        <span className="md:hidden">
                          {t("schedule.morningStaffShort", locale)}
                        </span>
                        <span className="hidden md:inline">
                          {t("schedule.morningStaff", locale)}
                        </span>
                      </div>
                      <div className="text-[8px] md:text-xs text-orange-600 font-medium">
                        <span className="md:hidden">
                          {t("schedule.afternoonStaffShort", locale)}
                        </span>
                        <span className="hidden md:inline">
                          {t("schedule.afternoonStaff", locale)}
                        </span>
                      </div>
                    </div>
                  </div>
                {weekDays.map((day, index) => {
                  const { morning, afternoon } = getShiftCounts(day);
                  return (
                    <div
                      key={index}
                      className="min-w-0 bg-muted/30 p-px text-center border rounded-sm md:w-auto md:p-2 md:rounded-md"
                    >
                      <div className="flex flex-col gap-px">
                        <div className="text-[9px] md:text-xs text-blue-600 font-medium">
                          {morning}
                        </div>
                        <div className="text-[9px] md:text-xs text-orange-600 font-medium">
                          {afternoon}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 사용자별 행 */}
              {users.map((user) => (
                <div
                  key={user.id}
                  className="grid grid-cols-[40px_repeat(7,minmax(0,1fr))] md:grid-cols-8 gap-px md:gap-1 mb-px md:mb-1"
                >
                  {/* 사용자 정보 */}
                  <div
                    className={`min-w-0 md:w-auto p-px md:p-2 border rounded-sm md:rounded-md bg-muted/50 ${
                      canManage
                        ? "cursor-pointer hover:bg-muted/70 transition-colors touch-manipulation"
                        : ""
                    }`}
                    onClick={() => handleUserNameClick(user.id)}
                  >
                    <div className="flex items-center gap-0.5 md:gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[9px] md:text-sm font-medium leading-tight md:truncate">
                          <span className="md:hidden">
                            {formatMobileUserName(user.name)}
                          </span>
                          <span className="hidden md:inline">{user.name}</span>
                        </div>
                        <div className="text-[8px] md:text-xs text-blue-600 font-medium">
                          {getUserTotalHours(user.id)}h
                        </div>
                        {user.roles.length > 0 && (
                          <div className="flex gap-0.5 mt-px flex-wrap items-center">
                            <span className="text-[7px] md:text-xs font-semibold text-muted-foreground">
                              {user.roles.map(getRoleInitial).join("/")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 각 날짜별 셀 */}
                  {weekDays.map((day, dayIndex) => {
                    const dayStr = getDateKey(day);
                    const dayOfWeek = day.getDay();

                    // 해당 사용자의 해당 날짜 모든 배정 조회
                    const dayAssignments = filteredAssignments.filter(
                      (a) => a.userId === user.id && a.date === dayStr
                    );

                    const availability = getAvailabilityForUserDate(
                      user.id,
                      dayStr
                    );
                    const crossStoreDayAssignments =
                      getCrossStoreAssignmentsForUserDate(
                        user.authUserId,
                        dayStr
                      );
                    const isUnavailable = availability !== null;

                    // 해당 요일의 영업 시간 확인
                    const dayBusinessHour = businessHours.find(
                      (h) => h.weekday === dayOfWeek
                    );
                    const closeMin =
                      dayBusinessHour?.close_min === 0
                        ? 1440
                        : dayBusinessHour?.close_min ?? 0;
                    const isBusinessDay =
                      dayBusinessHour && dayBusinessHour.open_min < closeMin;

                    const isSelected =
                      selectedCell?.userId === user.id &&
                      selectedCell?.date === dayStr;

                    // Difficult day 체크
                    const userDifficultDaysSet = userDifficultDays.get(user.id);
                    const isDifficultDay =
                      userDifficultDaysSet?.has(dayOfWeek) || false;
                    const userPreferredDaysSet = userPreferredDays.get(user.id);
                    const isPreferredDay =
                      userPreferredDaysSet?.has(dayOfWeek) || false;

                    return (
                      <div
                        key={dayIndex}
                        className={`
                          min-w-0 md:w-auto p-px md:p-2 border rounded-sm md:rounded-md min-h-[48px] md:min-h-[100px] cursor-pointer transition-colors touch-manipulation
                          ${
                            isSelected
                              ? "bg-primary/10 border-primary"
                              : isBusinessDay
                              ? "bg-background hover:bg-muted/50"
                              : "bg-muted/20"
                          }
                          ${isUnavailable ? "bg-red-50 border-red-200" : ""}
                          ${
                            isDifficultDay && !isUnavailable
                              ? "bg-yellow-50 border-yellow-200"
                              : ""
                          }
                          ${
                            isPreferredDay &&
                            !isUnavailable &&
                            !isDifficultDay
                              ? "bg-emerald-50 border-emerald-200"
                              : ""
                          }
                        `}
                        onClick={() => {
                          handleCellClick(user.id, dayStr);
                        }}
                      >
                        <div className="space-y-px md:space-y-1">
                          {/* Unavailable 표시 (스케줄과 함께 표시) */}
                          {isUnavailable && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-px p-px md:p-1 rounded-sm md:rounded bg-red-50 border border-red-200 text-red-600">
                                  <AlertCircle className="h-2 w-2 md:h-3 md:w-3 flex-shrink-0" />
                                  <span className="text-[8px] md:text-xs font-medium truncate">
                                    X
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="text-sm">
                                  <div className="font-medium">
                                    {t("availability.unavailable", locale)}
                                  </div>
                                  {availability.reason && (
                                    <div className="text-muted-foreground">
                                      {availability.reason}
                                    </div>
                                  )}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          )}

                          {crossStoreDayAssignments.length > 0 && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-px rounded-sm border border-sky-200 bg-sky-50 p-px text-sky-700 md:p-1">
                                  <span className="text-[7px] font-semibold md:text-xs">
                                    {t("schedule.crossStoreBadge", locale)}:
                                  </span>
                                  <span className="text-[8px] font-medium md:text-xs">
                                    {crossStoreDayAssignments
                                      .map((assignment) => assignment.shortCode)
                                      .join("/")}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="space-y-1 text-sm">
                                  <div className="font-medium">
                                    {t("schedule.crossStoreTooltipTitle", locale)}
                                  </div>
                                  {crossStoreDayAssignments.map((assignment, index) => (
                                    <div key={`${assignment.storeId}-${index}`}>
                                      {assignment.storeName} (
                                      {formatTime(assignment.startTime)} -{" "}
                                      {formatTime(assignment.endTime)})
                                    </div>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          )}

                          {/* 배정된 근무들 */}
                          {dayAssignments.length > 0
                            ? dayAssignments.map((assignment) => (
                                <Tooltip key={assignment.id}>
                                  <TooltipTrigger asChild>
                                    <div
                                      className={`
                                      p-px md:p-1.5 rounded-sm md:rounded text-xs cursor-pointer
                                      ${
                                        assignment.status === "CONFIRMED"
                                          ? "bg-green-100 text-green-800 border border-green-200"
                                          : "bg-blue-100 text-blue-800 border border-blue-200"
                                      }
                                    `}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        // 스케줄 클릭 시에도 모달 열기
                                        handleCellClick(user.id, dayStr);
                                        onAssignmentClick?.(assignment);
                                      }}
                                    >
                                      {/* 워크 아이템 이름 - 모바일에서는 축약 */}
                                      <div className="flex items-center gap-px mb-px">
                                        <Clock className="h-2 w-2 md:h-3 md:w-3 flex-shrink-0" />
                                        <span className="font-medium truncate text-[8px] md:text-xs leading-tight">
                                          <span className="md:hidden">{assignment.workItemName.slice(0, 3)}</span>
                                          <span className="hidden md:inline">{assignment.workItemName}</span>
                                        </span>
                                      </div>
                                      {/* 시간 - 두 줄로 표시 */}
                                      <div className="text-[7px] md:text-xs opacity-75 leading-tight">
                                        <div className="md:hidden space-y-px">
                                          <div className="flex items-center gap-px">
                                            <span className="opacity-50">▼</span>
                                            <span>{formatTime(assignment.startTime)}</span>
                                          </div>
                                          <div className="flex items-center gap-px">
                                            <span className="opacity-50">▲</span>
                                            <span>{formatTime(assignment.endTime)}</span>
                                          </div>
                                        </div>
                                        <div className="hidden md:block">
                                          {formatTime(assignment.startTime)}-{formatTime(assignment.endTime)}
                                        </div>
                                      </div>
                                      {/* 역할 이니셜 표시 */}
                                      {(assignment.requiredRoles?.length ?? 0) > 0 && (
                                        <div className="flex gap-px mt-px flex-wrap">
                                          {(assignment.requiredRoles || [])
                                            .slice(0, 3)
                                            .map((role, roleIndex) => (
                                              <span
                                                key={roleIndex}
                                                className="text-[7px] md:text-xs font-semibold opacity-60"
                                              >
                                                {getRoleInitial(role)}
                                              </span>
                                            ))}
                                        </div>
                                      )}
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <div className="text-sm">
                                      <div className="font-medium">
                                        {assignment.workItemName}
                                      </div>
                                      <div className="text-muted-foreground">
                                        {formatTime(assignment.startTime)} -{" "}
                                        {formatTime(assignment.endTime)}
                                      </div>
                                      {(assignment.requiredRoles?.length ?? 0) >
                                        0 && (
                                        <div className="mt-1">
                                          <div className="text-xs font-medium">
                                            Required Roles:
                                          </div>
                                          <div className="text-xs text-muted-foreground">
                                            {(
                                              assignment.requiredRoles || []
                                            ).join(", ")}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              ))
                            : isBusinessDay
                            ? // 빈 근무 셀 (unavailable이 없을 때만 표시)
                              !isUnavailable && (
                                <div className="flex items-center justify-center h-full text-muted-foreground opacity-50">
                                  <span className="text-xs">-</span>
                                </div>
                              )
                            : // 휴무일 (unavailable이 없을 때만 표시)
                              !isUnavailable && (
                                <div className="flex items-center justify-center h-full text-muted-foreground opacity-30">
                                  <span className="text-xs">
                                    {t("schedule.closed", locale)}
                                  </span>
                                </div>
                              )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}

              {/* 빈 사용자가 있는 경우 */}
              {users.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-8 w-8 mx-auto mb-2" />
                  <p className="text-sm">{t("schedule.noUsers", locale)}</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={selectedCoverageDay !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedCoverageDay(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              {selectedCoverageDay &&
                t("schedule.coverageDialogTitle", locale, {
                  date: selectedCoverageDay.date,
                })}
            </DialogTitle>
            <DialogDescription>
              {t("schedule.coverageDialogDescription", locale)}
            </DialogDescription>
          </DialogHeader>

          <div className="divide-y rounded-md border">
            {selectedCoverageDay?.warnings.map((warning) => {
              const isUnassigned = warning.assignedHeadcount === 0;
              return (
                <div
                  key={warning.segmentId}
                  className={`space-y-2 p-3 ${
                    isUnassigned ? "bg-red-50/50" : "bg-amber-50/50"
                  }`}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold">
                        {warning.segmentName}
                      </p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {formatTimeFromMinutes(warning.startMin)}–
                        {formatTimeFromMinutes(warning.endMin)}
                      </p>
                    </div>
                    <Badge
                      variant={isUnassigned ? "destructive" : "outline"}
                      className={
                        isUnassigned
                          ? "shrink-0 whitespace-nowrap"
                          : "shrink-0 whitespace-nowrap border-amber-300 bg-amber-100 text-amber-900"
                      }
                    >
                      {t(
                        isUnassigned
                          ? "schedule.coverageUnassignedStatus"
                          : "schedule.coveragePartialStatus",
                        locale
                      )}
                    </Badge>
                  </div>
                  <p className="text-sm">
                    {t("schedule.coverageHeadcount", locale, {
                      assigned: warning.assignedHeadcount,
                      required: warning.requiredHeadcount,
                    })}
                  </p>
                  {warning.missingRoleNames.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                      {t("schedule.coverageMissingRoles", locale, {
                        roles: warning.missingRoleNames.join(", "),
                      })}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {selectedCoverageDay && selectedCoverageDay.warnings.length > 0 && (
            <section
              className="space-y-3 rounded-md border bg-muted/20 p-3"
              aria-labelledby="coverage-timeline-title"
              data-testid="coverage-timeline"
            >
              <div className="space-y-1">
                <h3
                  id="coverage-timeline-title"
                  className="text-sm font-semibold"
                >
                  {t("schedule.coverageTimelineTitle", locale)}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {t("schedule.coverageTimelineDescription", locale)}
                </p>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-red-400 bg-red-200"
                    aria-hidden="true"
                  />
                  {t("schedule.coverageUnassignedStatus", locale)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-amber-400 bg-amber-200"
                    aria-hidden="true"
                  />
                  {t("schedule.coveragePartialStatus", locale)}
                </span>
              </div>

              {(() => {
                const warningStart = Math.min(
                  ...selectedCoverageDay.warnings.map(
                    (warning) => warning.startMin
                  )
                );
                const warningEnd = Math.max(
                  ...selectedCoverageDay.warnings.map(
                    (warning) => warning.endMin
                  )
                );
                const selectedBusinessHour = businessHours.find(
                  (businessHour) =>
                    businessHour.weekday ===
                    getLocalWeekday(selectedCoverageDay.date)
                );
                const businessClose =
                  selectedBusinessHour?.close_min === 0
                    ? 1440
                    : selectedBusinessHour?.close_min;
                let timelineStart = warningStart;
                let timelineEnd = warningEnd;

                if (
                  selectedBusinessHour &&
                  businessClose !== undefined &&
                  selectedBusinessHour.open_min < businessClose
                ) {
                  timelineStart = Math.min(
                    selectedBusinessHour.open_min,
                    warningStart
                  );
                  timelineEnd = Math.max(businessClose, warningEnd);
                }
                const timelineDuration = Math.max(
                  timelineEnd - timelineStart,
                  1
                );

                return (
                  <div className="space-y-1.5">
                    <div
                      className="relative h-12 overflow-hidden rounded-md border bg-background"
                      role="list"
                      aria-label={t("schedule.coverageTimelineTitle", locale)}
                    >
                      {selectedCoverageDay.warnings.map((warning, index) => {
                        const isUnassigned =
                          warning.assignedHeadcount === 0;
                        const start = formatTimeFromMinutes(warning.startMin);
                        const end = formatTimeFromMinutes(warning.endMin);
                        const left =
                          ((warning.startMin - timelineStart) /
                            timelineDuration) *
                          100;
                        const width =
                          (Math.max(warning.endMin - warning.startMin, 1) /
                            timelineDuration) *
                          100;
                        const bandLabel =
                          width >= 24
                            ? `${index + 1} · ${start}–${end}`
                            : `${index + 1}`;

                        return (
                          <div
                            key={warning.segmentId}
                            role="listitem"
                            aria-label={t(
                              "schedule.coverageTimelineSegmentLabel",
                              locale,
                              {
                                name: warning.segmentName,
                                start,
                                end,
                                status: t(
                                  isUnassigned
                                    ? "schedule.coverageUnassignedStatus"
                                    : "schedule.coveragePartialStatus",
                                  locale
                                ),
                                assigned: warning.assignedHeadcount,
                                required: warning.requiredHeadcount,
                              }
                            )}
                            className={`absolute inset-y-0 flex min-w-0 items-center justify-center overflow-hidden border-x px-1 ${
                              isUnassigned
                                ? "border-red-400 bg-red-200 text-red-950"
                                : "border-amber-400 bg-amber-200 text-amber-950"
                            }`}
                            style={{ left: `${left}%`, width: `${width}%` }}
                            data-coverage-status={
                              isUnassigned ? "unassigned" : "partial"
                            }
                          >
                            <span className="whitespace-nowrap text-[10px] font-semibold tabular-nums sm:text-xs">
                              {bandLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground sm:text-xs">
                      <span>{formatTimeFromMinutes(timelineStart)}</span>
                      <span>{formatTimeFromMinutes(timelineEnd)}</span>
                    </div>
                    <div className="grid gap-1.5 pt-1 sm:grid-cols-2">
                      {selectedCoverageDay.warnings.map((warning, index) => {
                        const isUnassigned =
                          warning.assignedHeadcount === 0;
                        return (
                          <div
                            key={warning.segmentId}
                            className="flex min-w-0 items-center gap-2 text-xs"
                          >
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border text-[10px] font-bold ${
                                isUnassigned
                                  ? "border-red-400 bg-red-200 text-red-950"
                                  : "border-amber-400 bg-amber-200 text-amber-950"
                              }`}
                              aria-hidden="true"
                            >
                              {index + 1}
                            </span>
                            <span className="min-w-0 truncate font-medium">
                              {warning.segmentName}
                            </span>
                            <span className="ml-auto shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">
                              {formatTimeFromMinutes(warning.startMin)}–
                              {formatTimeFromMinutes(warning.endMin)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </section>
          )}
        </DialogContent>
      </Dialog>

      {/* 선택 모달 */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open && isModalLoading) {
            return;
          }

          setIsModalOpen(open);
          if (!open) {
            // 모달이 닫힐 때 선택된 근무 항목 및 이전 모드 초기화
            setSelectedWorkItem("");
            setShowTransferMode(false);
            setSelectedTransferUserId("");
            setModalError(null);
          }
        }}
      >
        <DialogContent
          className="sm:max-w-md"
          onInteractOutside={(e) => {
            if (isModalLoading) {
              e.preventDefault();
            }
          }}
          onEscapeKeyDown={(e) => {
            if (isModalLoading) {
              e.preventDefault();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {modalCell && (
                <>
                  {modalCell.userName} -{" "}
                  {format(parseLocalDate(modalCell.date), "MM/dd (EEE)", {
                    locale: dateLocales[locale],
                  })}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {t("schedule.selectAction", locale)}
            </div>
            {modalError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{modalError}</AlertDescription>
              </Alert>
            )}

            {/* 선택 셀의 출근 불가/요일 출근 불가 정보 */}
            {modalCell &&
              (() => {
                const availability = getAvailabilityForUserDate(
                  modalCell.userId,
                  modalCell.date
                );
                const weekday = getLocalWeekday(modalCell.date);
                const cachedDifficultDay =
                  userDifficultDays.get(modalCell.userId)?.has(weekday) ||
                  false;
                const isDifficultDay =
                  modalDifficultWeekdays.has(weekday) || cachedDifficultDay;

                if (!availability && !isDifficultDay && !isModalDifficultLoading) {
                  return null;
                }

                const weekdayNames = [
                  t("user.weekdays.sunday", locale),
                  t("user.weekdays.monday", locale),
                  t("user.weekdays.tuesday", locale),
                  t("user.weekdays.wednesday", locale),
                  t("user.weekdays.thursday", locale),
                  t("user.weekdays.friday", locale),
                  t("user.weekdays.saturday", locale),
                ];

                return (
                  <Alert className="border-amber-200 bg-amber-50">
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                    <AlertTitle className="text-amber-700">
                      {t("schedule.warnings", locale)}
                    </AlertTitle>
                    <AlertDescription className="space-y-1 text-amber-700">
                      {isModalDifficultLoading && (
                        <div className="text-xs text-amber-600">
                          {t("common.loading", locale)}
                        </div>
                      )}
                      {availability && (
                        <div>
                          <span className="font-medium">
                            {t("availability.unavailable", locale)}
                          </span>
                          {availability.reason && (
                            <span>
                              {" "}
                              ({t("availability.reason", locale)}:{" "}
                              {availability.reason})
                            </span>
                          )}
                        </div>
                      )}
                      {isDifficultDay && (
                        <div>
                          <span className="font-medium">
                            {t("schedule.warning.difficultDayName", locale)}
                          </span>
                          : {weekdayNames[weekday]}
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>
                );
              })()}

            {/* 기존 스케줄 정보 표시 */}
            {modalCell &&
              (() => {
                const existingAssignments = filteredAssignments.filter(
                  (a) =>
                    a.userId === modalCell.userId &&
                    a.date === modalCell.date &&
                    isCountedAssignment(a.status)
                );

                if (existingAssignments.length) {
                  return (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <div className="text-sm font-medium text-blue-800 mb-1">
                        {t("schedule.currentSchedule", locale)}
                      </div>
                      {existingAssignments.map((assignment) => (
                        <div key={assignment.id} className="space-y-2 py-1 text-sm text-blue-700">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>{assignment.workItemName} · {formatTime(assignment.startTime)}–{formatTime(assignment.endTime)}</span>
                            {canManage || (currentAuthUserId && users.find((member) => member.id === assignment.userId)?.authUserId === currentAuthUserId) ? (
                              <Link className="rounded-md border border-blue-200 bg-white px-2 py-2 text-xs font-medium text-blue-800 hover:bg-blue-100" href={`/${locale}/attendance?date=${assignment.date}&assignment=${assignment.id}${canManage ? "" : "&view=mine"}`}>
                                {t("attendance.title", locale)}
                              </Link>
                            ) : null}
                          </div>
                          {canManage && (assignment.status === "ASSIGNED" ? (
                            <Button type="button" size="sm" variant="outline" disabled={isModalLoading} onClick={() => saveEmployeeShift(assignment.id, { status: "CONFIRMED" })}>
                              {t("mySchedule.confirmShift", locale)}
                            </Button>
                          ) : (
                            <details>
                              <summary className="cursor-pointer py-1 font-semibold">{t("mySchedule.editTimes", locale)}</summary>
                              <form className="mt-2 space-y-2" onSubmit={(event) => {
                                event.preventDefault();
                                const times = new FormData(event.currentTarget);
                                const edited = editedShiftTimes(assignment, String(times.get("start")), String(times.get("end")));
                                if (edited.start_time || edited.end_time) void saveEmployeeShift(assignment.id, edited);
                              }}>
                                <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                                  <label className="min-w-0 space-y-1">
                                    <span>{t("mySchedule.startTime", locale)}</span>
                                    <Input type="time" name="start" defaultValue={shiftInputTime(assignment.startTime)} disabled={isModalLoading} required />
                                  </label>
                                  <label className="min-w-0 space-y-1">
                                    <span>{t("mySchedule.endTime", locale)}</span>
                                    <Input type="time" name="end" defaultValue={shiftInputTime(assignment.endTime)} disabled={isModalLoading} required />
                                  </label>
                                </div>
                                <Button type="submit" size="sm" disabled={isModalLoading}>{t("mySchedule.saveTimes", locale)}</Button>
                              </form>
                            </details>
                          ))}
                        </div>
                      ))}
                    </div>
                  );
                }
                return null;
              })()}

            {/* 액션 선택: 근무 항목 추가/수정 또는 이전 */}
            {!showTransferMode ? (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {t("schedule.selectWorkItem", locale)}
                </label>
                <Select
                  value={selectedWorkItem}
                  disabled={isModalLoading}
                  onValueChange={async (value) => {
                    setModalError(null);
                    setSelectedWorkItem(value);

                    if (value === "TRANSFER_SCHEDULE") {
                      // 이전 모드 활성화
                      setShowTransferMode(true);
                      setSelectedWorkItem("");
                      return;
                    }

                    if (value === "DELETE_SCHEDULE") {
                      // 스케줄 삭제 로직
                      if (!modalCell) return;

                      setIsModalLoading(true);
                      try {
                        const existingAssignment = filteredAssignments.find(
                          (a) =>
                            a.userId === modalCell.userId &&
                            a.date === modalCell.date
                        );

                        if (!existingAssignment) {
                          alert(t("schedule.noScheduleToDelete", locale));
                          return;
                        }

                        const response = await fetch(
                          `/api/schedule/assignments/${existingAssignment.id}`,
                          {
                            method: "DELETE",
                          }
                        );

                        if (response.ok) {
                          const result = await response.json();
                          if (result.success) {
                            if (onScheduleChange) {
                              onScheduleChange();
                            }
                            setIsModalOpen(false);
                          } else {
                            alert(t("schedule.scheduleDeleteError", locale));
                          }
                        } else {
                          alert(t("schedule.scheduleDeleteError", locale));
                        }
                      } catch (error) {
                        console.error("스케줄 삭제 오류:", error);
                        alert(t("schedule.scheduleDeleteError", locale));
                      } finally {
                        setIsModalLoading(false);
                      }
                    } else if (value && value !== "DELETE_SCHEDULE") {
                      // 스케줄 추가/수정 로직
                      if (!modalCell || !modalCell.userId) {
                        console.error(
                          "modalCell 또는 userId가 없습니다:",
                          modalCell
                        );
                        alert(t("schedule.scheduleAddError", locale));
                        return;
                      }

                      setIsModalLoading(true);

                      // 기존 스케줄이 있는지 확인
                      const existingAssignment = filteredAssignments.find(
                        (a) =>
                          a.userId === modalCell.userId &&
                          a.date === modalCell.date &&
                          isCountedAssignment(a.status)
                      );

                      try {
                        const selectedItem = workItems.find(
                          (item) => item.id === value
                        );

                        const startTime = selectedItem?.start_min
                          ? formatTimeFromMinutes(selectedItem.start_min)
                          : "09:00";
                        const endTime = selectedItem?.end_min
                          ? formatTimeFromMinutes(selectedItem.end_min)
                          : "18:00";

                        const requestData = {
                          store_id: storeId,
                          user_id: modalCell.userId,
                          work_item_id: value,
                          date: modalCell.date,
                          start_time: startTime,
                          end_time: endTime,
                        };
                        const modalUser = users.find(
                          (user) => user.id === modalCell.userId
                        );
                        const crossStoreConflicts =
                          getCrossStoreConflictsForUserDate(
                            modalUser?.authUserId,
                            modalCell.date,
                            startTime,
                            endTime
                          );

                        if (crossStoreConflicts.length > 0) {
                          setWarningData({
                            type: "CROSS_STORE_CONFLICT",
                            userName: modalCell.userName,
                            date: modalCell.date,
                            conflicts: crossStoreConflicts,
                            blocking: true,
                          });
                          setPendingScheduleData(null);
                          setShowWarningDialog(true);
                          setIsModalLoading(false);
                          return;
                        }

                        // 경고 확인 (새 스케줄 추가 시에만)
                        if (!existingAssignment) {
                          try {
                            // 사용자 정보 조회 (store_users 기반)
                            const userResponse = await fetch(
                              `/api/stores/${storeId}/users/${modalCell.userId}`
                            );
                            const userResult = await userResponse.json();

                            if (userResult.success && userResult.data) {
                              const userData = userResult.data;

                              // 새 스케줄 시간 계산
                              const unpaidBreakMin =
                                selectedItem?.unpaid_break_min || 0;
                              const newHours =
                                Math.round(
                                  (calculatePaidMinutes(
                                    startTime,
                                    endTime,
                                    unpaidBreakMin
                                  ) /
                                    60) *
                                    10
                                ) / 10;
                              const totalHours = getUserTotalHours(
                                modalCell.userId,
                                {
                                  startTime,
                                  endTime,
                                  unpaidBreakMin,
                                }
                              );

                              // 1. Difficult Work Days 확인
                              const scheduleDate = parseLocalDate(modalCell.date);
                              const scheduleWeekday = scheduleDate.getDay(); // 0=일요일, 6=토요일
                              const preferredWeekdays =
                                userData.preferredWeekdays || [];
                              const isDifficultDay = preferredWeekdays.some(
                                (pw: {
                                  weekday: number;
                                  is_preferred: boolean;
                                }) =>
                                  pw.weekday === scheduleWeekday &&
                                  pw.is_preferred === true
                              );

                              if (isDifficultDay) {
                                const weekdayNames = [
                                  t("user.weekdays.sunday", locale),
                                  t("user.weekdays.monday", locale),
                                  t("user.weekdays.tuesday", locale),
                                  t("user.weekdays.wednesday", locale),
                                  t("user.weekdays.thursday", locale),
                                  t("user.weekdays.friday", locale),
                                  t("user.weekdays.saturday", locale),
                                ];
                                setWarningData({
                                  type: "DIFFICULT_DAY",
                                  userName: modalCell.userName,
                                  difficultDayName:
                                    weekdayNames[scheduleWeekday],
                                  weekday: scheduleWeekday,
                                });
                                setPendingScheduleData({
                                  requestData,
                                  existingAssignment,
                                });
                                setShowWarningDialog(true);
                                setIsModalLoading(false);
                                return;
                              }

                              // 2. Desired Weekly Hours 초과 확인
                              if (userData.desiredWeeklyHours) {
                                const desiredHours =
                                  userData.desiredWeeklyHours;
                                const currentHours = getUserTotalHours(
                                  modalCell.userId
                                );

                                if (totalHours > desiredHours) {
                                  setWarningData({
                                    type: "DESIRED_HOURS",
                                    userName: modalCell.userName,
                                    currentHours,
                                    desiredHours,
                                    newHours,
                                    totalHours,
                                  });
                                  setPendingScheduleData({
                                    requestData,
                                    existingAssignment,
                                  });
                                  setShowWarningDialog(true);
                                  setIsModalLoading(false);
                                  return;
                                }
                              }

                              // 3. Max Morning/Afternoon Staff 확인
                              const scheduleDay = weekDays.find(
                                (day) =>
                                  format(day, "yyyy-MM-dd") === modalCell.date
                              );
                              if (scheduleDay) {
                                const {
                                  morning: currentMorning,
                                  afternoon: currentAfternoon,
                                } = getShiftCounts(scheduleDay);

                                // 새 스케줄이 오전인지 오후인지 확인
                                const startMinForShift =
                                  parseInt(startTime.split(":")[0]) * 60 +
                                  parseInt(startTime.split(":")[1]);
                                const isMorningShift =
                                  startMinForShift < shiftBoundaryTimeMin;

                                // 새 스케줄 추가 후 인원 수 계산
                                const newMorningCount = isMorningShift
                                  ? currentMorning + 1
                                  : currentMorning;
                                const newAfternoonCount = !isMorningShift
                                  ? currentAfternoon + 1
                                  : currentAfternoon;

                                // 오전 최대 인원 초과 확인
                                if (
                                  maxMorningStaff > 0 &&
                                  newMorningCount > maxMorningStaff
                                ) {
                                  setWarningData({
                                    type: "MAX_STAFF",
                                    userName: modalCell.userName,
                                    shiftType: "morning",
                                    currentStaff: currentMorning,
                                    maxStaff: maxMorningStaff,
                                  });
                                  setPendingScheduleData({
                                    requestData,
                                    existingAssignment,
                                  });
                                  setShowWarningDialog(true);
                                  setIsModalLoading(false);
                                  return;
                                }

                                // 오후 최대 인원 초과 확인
                                if (
                                  maxAfternoonStaff > 0 &&
                                  newAfternoonCount > maxAfternoonStaff
                                ) {
                                  setWarningData({
                                    type: "MAX_STAFF",
                                    userName: modalCell.userName,
                                    shiftType: "afternoon",
                                    currentStaff: currentAfternoon,
                                    maxStaff: maxAfternoonStaff,
                                  });
                                  setPendingScheduleData({
                                    requestData,
                                    existingAssignment,
                                  });
                                  setShowWarningDialog(true);
                                  setIsModalLoading(false);
                                  return;
                                }
                              }
                            }
                          } catch (error) {
                            console.error("사용자 정보 조회 오류:", error);
                            // 에러가 발생해도 스케줄 추가는 계속 진행
                          }
                        }

                        console.log("스케줄 요청 데이터:", requestData);

                        let response;

                        if (existingAssignment) {
                          // 기존 스케줄이 있으면 수정 (PATCH)
                          console.log(
                            "기존 스케줄 수정:",
                            existingAssignment.id
                          );
                          response = await fetch(
                            `/api/schedule/assignments/${existingAssignment.id}`,
                            {
                              method: "PATCH",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify({
                                work_item_id: value,
                                start_time: selectedItem?.start_min
                                  ? formatTimeFromMinutes(
                                      selectedItem.start_min
                                    )
                                  : "09:00",
                                end_time: selectedItem?.end_min
                                  ? formatTimeFromMinutes(selectedItem.end_min)
                                  : "18:00",
                              }),
                            }
                          );

                          // PATCH 응답도 동일하게 처리
                          if (response.ok) {
                            const result = await response.json();
                            if (result.success) {
                              // 경고가 있는 경우 모달 표시
                              if (result.warning) {
                                const availability = getAvailabilityForUserDate(
                                  modalCell?.userId || "",
                                  modalCell?.date || ""
                                );
                                setWarningData({
                                  type: "UNAVAILABLE",
                                  userName: modalCell?.userName || "",
                                  date: modalCell?.date || "",
                                  reason: availability?.reason,
                                });
                                setPendingScheduleData({
                                  requestData: {
                                    work_item_id: value,
                                    start_time: selectedItem?.start_min
                                      ? formatTimeFromMinutes(
                                          selectedItem.start_min
                                        )
                                      : "09:00",
                                    end_time: selectedItem?.end_min
                                      ? formatTimeFromMinutes(
                                          selectedItem.end_min
                                        )
                                      : "18:00",
                                  },
                                  existingAssignment,
                                });
                                setShowWarningDialog(true);
                                setIsModalLoading(false);
                                return;
                              }

                              if (onScheduleChange) {
                                onScheduleChange();
                              }
                              setIsModalOpen(false);
                              return;
                            }
                          }
                        } else {
                          // 기존 스케줄이 없으면 추가 (POST)
                          console.log("새 스케줄 추가");
                          response = await fetch("/api/schedule/assignments", {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                            },
                            body: JSON.stringify(requestData),
                          });
                        }

                        console.log("API 응답 상태:", response.status);

                        if (response.ok) {
                          const result = await response.json();
                          console.log("API 응답 데이터:", result);
                          if (result.success) {
                            // 경고가 있는 경우 모달 표시
                            if (result.warning) {
                              const availability = getAvailabilityForUserDate(
                                modalCell?.userId || "",
                                modalCell?.date || ""
                              );
                              setWarningData({
                                type: "UNAVAILABLE",
                                userName: modalCell?.userName || "",
                                date: modalCell?.date || "",
                                reason: availability?.reason,
                              });
                              setPendingScheduleData({
                                requestData,
                                existingAssignment,
                              });
                              setShowWarningDialog(true);
                              setIsModalLoading(false);
                              return;
                            }

                            if (onScheduleChange) {
                              onScheduleChange();
                            }
                            setIsModalOpen(false);
                          } else {
                            console.error("API 오류:", result.error);
                            alert(
                              `${t("schedule.scheduleAddError", locale)}: ${
                                result.error
                              }`
                            );
                          }
                        } else {
                          const errorText = await response.text();
                          console.error(
                            "HTTP 오류:",
                            response.status,
                            errorText
                          );

                          // unavailable 에러인 경우 경고 모달로 처리
                          try {
                            const errorJson = JSON.parse(errorText);
                            if (
                              errorJson.error === "Cross-store schedule conflict"
                            ) {
                              setWarningData({
                                type: "CROSS_STORE_CONFLICT",
                                userName: modalCell?.userName || "",
                                date: modalCell?.date || "",
                                conflicts: errorJson.conflicts || [],
                                blocking: true,
                              });
                              setPendingScheduleData(null);
                              setShowWarningDialog(true);
                              setIsModalLoading(false);
                              return;
                            }
                            if (
                              errorJson.error ===
                              "User is unavailable for this date"
                            ) {
                              const availability = getAvailabilityForUserDate(
                                modalCell?.userId || "",
                                modalCell?.date || ""
                              );
                              setWarningData({
                                type: "UNAVAILABLE",
                                userName: modalCell?.userName || "",
                                date: modalCell?.date || "",
                                reason: availability?.reason,
                              });
                              setPendingScheduleData({
                                requestData,
                                existingAssignment,
                              });
                              setShowWarningDialog(true);
                              setIsModalLoading(false);
                              return;
                            }
                          } catch (e) {
                            // JSON 파싱 실패 시 기존 에러 처리
                          }

                          alert(
                            `${t("schedule.scheduleAddError", locale)}: ${
                              response.status
                            }`
                          );
                        }
                      } catch (error) {
                        console.error("스케줄 처리 오류:", error);
                        alert(t("schedule.scheduleAddError", locale));
                      } finally {
                        setIsModalLoading(false);
                      }
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        isModalLoading
                          ? t("schedule.processing", locale)
                          : t("schedule.selectWorkItemPlaceholder", locale)
                      }
                    />
                    {isModalLoading && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {workItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} ({formatTimeFromMinutes(item.start_min)} -{" "}
                        {formatTimeFromMinutes(item.end_min)})
                      </SelectItem>
                    ))}
                    {/* 기존 스케줄이 있는 경우에만 삭제 및 이전 옵션 표시 */}
                    {modalCell &&
                      filteredAssignments.some(
                        (a) =>
                          a.userId === modalCell.userId &&
                          a.date === modalCell.date &&
                          isCountedAssignment(a.status)
                      ) && (
                        <>
                          <SelectItem value="TRANSFER_SCHEDULE">
                            {t("schedule.transferSchedule", locale)}
                          </SelectItem>
                          <SelectItem value="DELETE_SCHEDULE">
                            {t("schedule.deleteSchedule", locale)}
                          </SelectItem>
                        </>
                      )}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              /* 스케줄 이전 모드 */
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    {t("schedule.transferTo", locale)}
                  </label>
                  <Select
                    value={selectedTransferUserId}
                    disabled={isModalLoading}
                    onValueChange={async (value) => {
                      if (!value || !modalCell) return;

                      setModalError(null);
                      setSelectedTransferUserId(value);
                      setIsModalLoading(true);

                      try {
                        // 기존 스케줄 찾기
                        const existingAssignment = filteredAssignments.find(
                          (a) =>
                            a.userId === modalCell.userId &&
                            a.date === modalCell.date &&
                            isCountedAssignment(a.status)
                        );

                        if (!existingAssignment) {
                          setModalError(t("schedule.noScheduleToDelete", locale));
                          setIsModalLoading(false);
                          return;
                        }

                        // 이전 대상 사용자 정보 조회 (store_users 기반)
                        try {
                          const targetUserResponse = await fetch(
                            `/api/stores/${storeId}/users/${value}`
                          );
                          const targetUserResult =
                            await targetUserResponse.json();

                          if (
                            targetUserResult.success &&
                            targetUserResult.data
                          ) {
                            const targetUserData = targetUserResult.data;
                            const targetUserName =
                              users.find((u) => u.id === value)?.name ||
                              targetUserData.name;

                            // 1. Difficult Work Days 확인
                            const scheduleDate = parseLocalDate(modalCell.date);
                            const scheduleWeekday = scheduleDate.getDay(); // 0=일요일, 6=토요일
                            const preferredWeekdays =
                              targetUserData.preferredWeekdays || [];
                            const isDifficultDay = preferredWeekdays.some(
                              (pw: {
                                weekday: number;
                                is_preferred: boolean;
                              }) =>
                                pw.weekday === scheduleWeekday &&
                                pw.is_preferred === true
                            );

                            if (isDifficultDay) {
                              const weekdayNames = [
                                t("user.weekdays.sunday", locale),
                                t("user.weekdays.monday", locale),
                                t("user.weekdays.tuesday", locale),
                                t("user.weekdays.wednesday", locale),
                                t("user.weekdays.thursday", locale),
                                t("user.weekdays.friday", locale),
                                t("user.weekdays.saturday", locale),
                              ];
                              setWarningData({
                                type: "TRANSFER_DIFFICULT_DAY",
                                userName: targetUserName,
                                difficultDayName: weekdayNames[scheduleWeekday],
                                weekday: scheduleWeekday,
                              });
                              setPendingScheduleData({
                                requestData: {
                                  user_id: value,
                                },
                                existingAssignment,
                              });
                              setShowWarningDialog(true);
                              setIsModalLoading(false);
                              return;
                            }

                            // 2. Desired Weekly Hours 초과 확인
                            if (targetUserData.desiredWeeklyHours) {
                              const desiredHours =
                                targetUserData.desiredWeeklyHours;
                              const currentHours = getUserTotalHours(value);

                              // 기존 스케줄 시간 계산
                              const unpaidBreakMin =
                                existingAssignment.unpaidBreakMin || 0;
                              const newHours =
                                Math.round(
                                  (calculatePaidMinutes(
                                    existingAssignment.startTime,
                                    existingAssignment.endTime,
                                    unpaidBreakMin
                                  ) /
                                    60) *
                                    10
                                ) / 10;
                              const totalHours = getUserTotalHours(value, {
                                startTime: existingAssignment.startTime,
                                endTime: existingAssignment.endTime,
                                unpaidBreakMin,
                              });

                              if (totalHours > desiredHours) {
                                setWarningData({
                                  type: "TRANSFER_DESIRED_HOURS",
                                  userName: targetUserName,
                                  currentHours,
                                  desiredHours,
                                  newHours,
                                  totalHours,
                                });
                                setPendingScheduleData({
                                  requestData: {
                                    user_id: value,
                                  },
                                  existingAssignment,
                                });
                                setShowWarningDialog(true);
                                setIsModalLoading(false);
                                return;
                              }
                            }
                          }
                        } catch (error) {
                          console.error(
                            "이전 대상 사용자 정보 조회 오류:",
                            error
                          );
                          // 에러가 발생해도 스케줄 이전은 계속 진행
                        }

                        // 스케줄 이전 (user_id 변경)
                        const response = await fetch(
                          `/api/schedule/assignments/${existingAssignment.id}`,
                          {
                            method: "PATCH",
                            headers: {
                              "Content-Type": "application/json",
                            },
                            body: JSON.stringify({
                              user_id: value,
                            }),
                          }
                        );

                        if (response.ok) {
                          const result = await response.json();
                          if (result.success) {
                            if (onScheduleChange) {
                              onScheduleChange();
                            }
                            setIsModalOpen(false);
                          } else {
                            setModalError(
                              `${t("schedule.transferError", locale)}: ${
                                result.error || "Unknown error"
                              }`
                            );
                          }
                        } else {
                          const errorData = await response.json().catch(() => ({
                            error: `HTTP ${response.status}`,
                          }));
                          setModalError(
                            `${t("schedule.transferError", locale)}: ${
                              errorData.error || response.status
                            }`
                          );
                        }
                      } catch (error) {
                        console.error("스케줄 이전 오류:", error);
                        setModalError(t("schedule.transferError", locale));
                      } finally {
                        setIsModalLoading(false);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          isModalLoading
                            ? t("schedule.processing", locale)
                            : t("schedule.transferToPlaceholder", locale)
                        }
                      />
                      {isModalLoading && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                    </SelectTrigger>
                    <SelectContent>
                      {users
                        .filter((user) => user.id !== modalCell?.userId) // 현재 유저 제외
                        .map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowTransferMode(false);
                    setSelectedTransferUserId("");
                    setModalError(null);
                  }}
                  disabled={isModalLoading}
                >
                  {t("common.back", locale)}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 경고 모달 (타입별 다른 메시지) */}
      <Dialog open={showWarningDialog} onOpenChange={setShowWarningDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <AlertCircle className="h-5 w-5" />
              {warningData && (
                <>
                  {warningData.type === "DESIRED_HOURS" &&
                    t("schedule.warning.exceedDesiredHours", locale)}
                  {warningData.type === "DIFFICULT_DAY" &&
                    t("schedule.warning.difficultDay", locale)}
                  {warningData.type === "MAX_STAFF" &&
                    t("schedule.warning.maxStaff", locale)}
                  {warningData.type === "TRANSFER_DESIRED_HOURS" &&
                    t("schedule.warning.transferDesiredHours", locale)}
                  {warningData.type === "TRANSFER_DIFFICULT_DAY" &&
                    t("schedule.warning.transferDifficultDay", locale)}
                  {warningData.type === "UNAVAILABLE" &&
                    t("schedule.warning.unavailable", locale)}
                  {warningData.type === "CROSS_STORE_CONFLICT" &&
                    t("schedule.warning.crossStoreConflict", locale)}
                  {warningData.type === "MULTI_DAY" &&
                    t("schedule.multiDaySchedule", locale)}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {warningData && (
              <>
                {/* MULTI_DAY - 복수 요일 경고 */}
                {warningData.type === "MULTI_DAY" &&
                  warningData.multiDayWarnings && (
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground mb-2">
                        <p>
                          <strong>{warningData.userName}</strong>{" "}
                          {t("schedule.warning.multiDayMessage", locale)}
                        </p>
                      </div>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {warningData.multiDayWarnings.map(
                          (dayWarning, index) => (
                            <Alert key={index} variant="destructive">
                              <AlertCircle className="h-4 w-4" />
                              <AlertTitle>
                                {format(parseLocalDate(dayWarning.date), "MM/dd (EEE)", {
                                  locale: dateLocales[locale],
                                })}
                              </AlertTitle>
                              <AlertDescription className="space-y-1 mt-2">
                                {dayWarning.warnings.map((warning, wIndex) => (
                                  <div key={wIndex} className="text-sm">
                                    {warning.type === "UNAVAILABLE" && (
                                      <div>
                                        {t(
                                          "schedule.warning.unavailableMessage",
                                          locale
                                        )}
                                        {warning.data.reason && (
                                          <span className="ml-1">
                                            ({warning.data.reason})
                                          </span>
                                        )}
                                      </div>
                                    )}
                                    {warning.type === "DIFFICULT_DAY" && (
                                      <div>
                                        {t(
                                          "schedule.warning.difficultDayMessage",
                                          locale
                                        )}{" "}
                                        ({warning.data.difficultDayName})
                                      </div>
                                    )}
                                    {warning.type === "DESIRED_HOURS" && (
                                      <div>
                                        {t(
                                          "schedule.warning.exceedDesiredHoursMessage",
                                          locale
                                        )}{" "}
                                        {t(
                                          "schedule.warning.totalHours",
                                          locale
                                        )}
                                        : {warning.data.totalHours}h /{" "}
                                        {t(
                                          "schedule.warning.desiredHours",
                                          locale
                                        )}
                                        : {warning.data.desiredHours}h
                                      </div>
                                    )}
                                    {warning.type === "MAX_STAFF" && (
                                      <div>
                                        {t(
                                          "schedule.warning.maxStaffMessage",
                                          locale
                                        )}{" "}
                                        (
                                        {warning.data.shiftType === "morning"
                                          ? t("schedule.morningStaff", locale)
                                          : t(
                                              "schedule.afternoonStaff",
                                              locale
                                            )}
                                        )
                                      </div>
                                    )}
                                    {warning.type === "CROSS_STORE_CONFLICT" && (
                                      <div>
                                        {t(
                                          "schedule.warning.crossStoreConflictMessage",
                                          locale
                                        )}
                                        <div className="mt-1 space-y-1">
                                          {(warning.data.conflicts || []).map(
                                            (
                                              conflict: CrossStoreAssignment,
                                              conflictIndex: number
                                            ) => (
                                              <div
                                                key={conflictIndex}
                                                className="text-xs"
                                              >
                                                {conflict.storeName} (
                                                {formatTime(conflict.startTime)} -{" "}
                                                {formatTime(conflict.endTime)})
                                              </div>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </AlertDescription>
                            </Alert>
                          )
                        )}
                      </div>
                    </div>
                  )}
                {/* DESIRED_HOURS 또는 TRANSFER_DESIRED_HOURS */}
                {(warningData.type === "DESIRED_HOURS" ||
                  warningData.type === "TRANSFER_DESIRED_HOURS") && (
                  <div className="text-sm text-muted-foreground">
                    <p className="mb-2">
                      <strong>{warningData.userName}</strong>{" "}
                      {warningData.type === "DESIRED_HOURS"
                        ? t(
                            "schedule.warning.exceedDesiredHoursMessage",
                            locale
                          )
                        : t(
                            "schedule.warning.transferDesiredHoursMessage",
                            locale
                          )}
                    </p>
                    <div className="space-y-1 mt-3">
                      <div className="flex justify-between">
                        <span>
                          {t("schedule.warning.currentHours", locale)}:
                        </span>
                        <span className="font-medium">
                          {warningData.currentHours}h
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>{t("schedule.warning.newHours", locale)}:</span>
                        <span className="font-medium">
                          +{warningData.newHours}h
                        </span>
                      </div>
                      <div className="flex justify-between border-t pt-1">
                        <span>{t("schedule.warning.totalHours", locale)}:</span>
                        <span className="font-medium text-amber-600">
                          {warningData.totalHours}h
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>
                          {t("schedule.warning.desiredHours", locale)}:
                        </span>
                        <span className="font-medium">
                          {warningData.desiredHours}h
                        </span>
                      </div>
                      <div className="flex justify-between text-amber-600 font-semibold">
                        <span>{t("schedule.warning.exceedBy", locale)}:</span>
                        <span>
                          +
                          {(
                            (warningData.totalHours || 0) -
                            (warningData.desiredHours || 0)
                          ).toFixed(1)}
                          h
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* DIFFICULT_DAY 또는 TRANSFER_DIFFICULT_DAY */}
                {(warningData.type === "DIFFICULT_DAY" ||
                  warningData.type === "TRANSFER_DIFFICULT_DAY") && (
                  <div className="text-sm text-muted-foreground">
                    <p className="mb-2">
                      <strong>{warningData.userName}</strong>{" "}
                      {warningData.type === "DIFFICULT_DAY"
                        ? t("schedule.warning.difficultDayMessage", locale)
                        : t(
                            "schedule.warning.transferDifficultDayMessage",
                            locale
                          )}
                    </p>
                    <div className="space-y-1 mt-3">
                      <div className="flex justify-between">
                        <span>
                          {t("schedule.warning.difficultDayName", locale)}:
                        </span>
                        <span className="font-medium text-amber-600">
                          {warningData.difficultDayName}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* MAX_STAFF */}
                {warningData.type === "MAX_STAFF" && (
                  <div className="text-sm text-muted-foreground">
                    <p className="mb-2">
                      {t("schedule.warning.maxStaffMessage", locale)}
                    </p>
                    <div className="space-y-1 mt-3">
                      <div className="flex justify-between">
                        <span>
                          {warningData.shiftType === "morning"
                            ? t("schedule.warning.maxMorningStaff", locale)
                            : t("schedule.warning.maxAfternoonStaff", locale)}
                          :
                        </span>
                        <span className="font-medium">
                          {warningData.maxStaff}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>
                          {warningData.shiftType === "morning"
                            ? t("schedule.warning.currentMorningStaff", locale)
                            : t(
                                "schedule.warning.currentAfternoonStaff",
                                locale
                              )}
                          :
                        </span>
                        <span className="font-medium text-amber-600">
                          {warningData.currentStaff} →{" "}
                          {(warningData.currentStaff || 0) + 1}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* UNAVAILABLE */}
                {warningData.type === "UNAVAILABLE" && (
                  <div className="text-sm text-muted-foreground">
                    <p className="mb-2">
                      <strong>{warningData.userName}</strong>{" "}
                      {t("schedule.warning.unavailableMessage", locale)}
                    </p>
                    <div className="space-y-1 mt-3">
                      <div className="flex justify-between">
                        <span>{t("availability.date", locale)}:</span>
                        <span className="font-medium">
                          {warningData.date
                            ? parseLocalDate(warningData.date).toLocaleDateString()
                            : ""}
                        </span>
                      </div>
                      {warningData.reason && (
                        <div className="flex justify-between">
                          <span>{t("availability.reason", locale)}:</span>
                          <span className="font-medium text-amber-600">
                            {warningData.reason}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {warningData.type === "CROSS_STORE_CONFLICT" && (
                  <div className="text-sm text-muted-foreground">
                    <p className="mb-2">
                      <strong>{warningData.userName}</strong>{" "}
                      {t("schedule.warning.crossStoreConflictMessage", locale)}
                    </p>
                    <div className="space-y-2">
                      {(warningData.conflicts || []).map((conflict, index) => (
                        <Alert key={`${conflict.storeId}-${index}`} variant="destructive">
                          <AlertCircle className="h-4 w-4" />
                          <AlertTitle>{conflict.storeName}</AlertTitle>
                          <AlertDescription>
                            {formatTime(conflict.startTime)} -{" "}
                            {formatTime(conflict.endTime)}
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowWarningDialog(false);
                      setWarningData(null);
                      setPendingScheduleData(null);
                      setIsModalLoading(false);
                    }}
                  >
                    {t("common.cancel", locale)}
                  </Button>
                  {!warningData?.blocking && (
                    <Button
                      variant="default"
                      onClick={async () => {
                        if (!pendingScheduleData) return;

                        setShowWarningDialog(false);
                        setIsModalLoading(true);

                        try {
                          let response;

                        if (pendingScheduleData.requestData.multiDay) {
                          // 복수 요일 일괄 등록
                          const selectedDaysArray =
                            pendingScheduleData.requestData.selectedDays || [];
                          const promises = selectedDaysArray.map(
                            (dateStr: string) => {
                              const requestData = {
                                store_id:
                                  pendingScheduleData.requestData.store_id,
                                user_id:
                                  pendingScheduleData.requestData.user_id,
                                work_item_id:
                                  pendingScheduleData.requestData.work_item_id,
                                date: dateStr,
                                start_time:
                                  pendingScheduleData.requestData.start_time,
                                end_time:
                                  pendingScheduleData.requestData.end_time,
                              };

                              return fetch("/api/schedule/assignments", {
                                method: "POST",
                                headers: {
                                  "Content-Type": "application/json",
                                },
                                body: JSON.stringify(requestData),
                              });
                            }
                          );

                          const results = await Promise.allSettled(promises);
                          const failed = results.filter(
                            (r) =>
                              r.status === "rejected" ||
                              (r.status === "fulfilled" && !r.value.ok)
                          );

                          if (failed.length > 0) {
                            const errorMessages = await Promise.all(
                              failed.map(async (r) => {
                                if (r.status === "rejected") {
                                  return r.reason?.message || "Unknown error";
                                } else {
                                  try {
                                    const errorText = await r.value.text();
                                    return errorText;
                                  } catch {
                                    return `HTTP ${r.value.status}`;
                                  }
                                }
                              })
                            );
                            alert(
                              `${t("schedule.scheduleAddError", locale)}: ${
                                failed.length
                              }개 실패\n${errorMessages.join("\n")}`
                            );
                            setIsModalLoading(false);
                            setWarningData(null);
                            setPendingScheduleData(null);
                            return;
                          }

                          if (onScheduleChange) {
                            onScheduleChange();
                          }
                          setIsMultiDayModalOpen(false);
                          setSelectedDays(new Set());
                          setMultiDayWarnings([]);
                          setSelectedWorkItem("");
                          setIsModalLoading(false);
                          setWarningData(null);
                          setPendingScheduleData(null);
                          return;
                        } else if (pendingScheduleData.existingAssignment) {
                          // 스케줄 수정 또는 이전
                          const patchData: any = {};

                          if (pendingScheduleData.requestData.user_id) {
                            // 스케줄 이전 (user_id 변경)
                            patchData.user_id =
                              pendingScheduleData.requestData.user_id;
                          } else {
                            // 스케줄 수정 (work_item_id, start_time, end_time 변경)
                            patchData.work_item_id =
                              pendingScheduleData.requestData.work_item_id;
                            patchData.start_time =
                              pendingScheduleData.requestData.start_time;
                            patchData.end_time =
                              pendingScheduleData.requestData.end_time;
                          }

                          response = await fetch(
                            `/api/schedule/assignments/${pendingScheduleData.existingAssignment.id}`,
                            {
                              method: "PATCH",
                              headers: {
                                "Content-Type": "application/json",
                              },
                              body: JSON.stringify(patchData),
                            }
                          );
                        } else {
                          // 새 스케줄 추가
                          response = await fetch("/api/schedule/assignments", {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                            },
                            body: JSON.stringify(
                              pendingScheduleData.requestData
                            ),
                          });
                        }

                        if (response.ok) {
                          const result = await response.json();
                          if (result.success) {
                            if (onScheduleChange) {
                              onScheduleChange();
                            }
                            setIsModalOpen(false);
                          } else {
                            console.error("API 오류:", result.error);
                            alert(
                              `${t("schedule.scheduleAddError", locale)}: ${
                                result.error
                              }`
                            );
                          }
                        } else {
                          const errorText = await response.text();
                          console.error(
                            "HTTP 오류:",
                            response.status,
                            errorText
                          );
                          alert(
                            `${t("schedule.scheduleAddError", locale)}: ${
                              response.status
                            }`
                          );
                        }
                        } catch (error) {
                          console.error("스케줄 처리 오류:", error);
                          alert(t("schedule.scheduleAddError", locale));
                        } finally {
                          setIsModalLoading(false);
                          setWarningData(null);
                          setPendingScheduleData(null);
                        }
                      }}
                    >
                      {t("common.confirm", locale)}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 복수 요일 선택 모달 */}
      <Dialog
        open={isMultiDayModalOpen}
        onOpenChange={(open) => {
          setIsMultiDayModalOpen(open);
          if (!open) {
            setIsUserDetailModalOpen(false);
            setSelectedDays(new Set());
            setMultiDayWarnings([]);
            setSelectedWorkItem("");
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {multiDayModalUser && (
                <>
                  {multiDayModalUser.userName} -{" "}
                  {t("schedule.multiDaySchedule", locale)}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsUserDetailModalOpen(true)}
                disabled={isModalLoading || !multiDayModalUser}
              >
                <User className="h-4 w-4 mr-2" />
                {t("user.detail", locale)}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openWeekdayPreferenceModal}
                disabled={isModalLoading || isWeekdayPreferenceLoading}
              >
                {isWeekdayPreferenceLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Settings2 className="h-4 w-4 mr-2" />
                )}
                {t("schedule.weekdayPreferences.manage", locale)}
              </Button>
            </div>
            {/* 근무 항목 선택 */}
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t("schedule.selectWorkItem", locale)}
              </label>
              <Select
                value={selectedWorkItem}
                disabled={isModalLoading}
                onValueChange={(value) => {
                  setSelectedWorkItem(value);
                }}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={t(
                      "schedule.selectWorkItemPlaceholder",
                      locale
                    )}
                  />
                </SelectTrigger>
                <SelectContent>
                  {workItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name} ({formatTimeFromMinutes(item.start_min)} -{" "}
                      {formatTimeFromMinutes(item.end_min)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 요일 선택 */}
            {selectedWorkItem && (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {t("schedule.selectDays", locale)}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {weekDays.map((day, index) => {
                    const dayStr = getDateKey(day);
                    const dayOfWeek = day.getDay();
                    const dayBusinessHour = businessHours.find(
                      (h) => h.weekday === dayOfWeek
                    );
                    const closeMin =
                      dayBusinessHour?.close_min === 0
                        ? 1440
                        : dayBusinessHour?.close_min ?? 0;
                    const isBusinessDay =
                      dayBusinessHour && dayBusinessHour.open_min < closeMin;
                    const isSelected = selectedDays.has(dayStr);
                    const availability = getAvailabilityForUserDate(
                      multiDayModalUser?.userId || "",
                      dayStr
                    );
                    const isUnavailable = availability !== null;

                    // 이미 스케줄이 등록되어 있는지 확인
                    const hasExistingSchedule = filteredAssignments.some(
                      (a) =>
                        a.userId === multiDayModalUser?.userId &&
                        a.date === dayStr &&
                        isCountedAssignment(a.status)
                    );

                    return (
                      <div
                        key={index}
                        className={`flex items-center space-x-2 p-2 border rounded-md ${
                          !isBusinessDay ? "opacity-50" : ""
                        } ${isUnavailable ? "bg-red-50 border-red-200" : ""} ${
                          hasExistingSchedule ? "bg-muted/30" : ""
                        }`}
                      >
                        <Checkbox
                          id={`day-${dayStr}`}
                          checked={isSelected}
                          disabled={
                            !isBusinessDay ||
                            isModalLoading ||
                            hasExistingSchedule
                          }
                          onCheckedChange={(checked) => {
                            const newSelected = new Set(selectedDays);
                            if (checked) {
                              newSelected.add(dayStr);
                            } else {
                              newSelected.delete(dayStr);
                            }
                            setSelectedDays(newSelected);
                          }}
                        />
                        <label
                          htmlFor={`day-${dayStr}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                        >
                          <div className="flex items-center justify-between">
                            <span>
                              {formatWeekday(day)} {formatDate(day)}
                            </span>
                            {isUnavailable && (
                              <Badge variant="destructive" className="text-xs">
                                {t("availability.unavailable", locale)}
                              </Badge>
                            )}
                          </div>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 버튼 */}
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setIsMultiDayModalOpen(false);
                  setSelectedDays(new Set());
                  setMultiDayWarnings([]);
                  setSelectedWorkItem("");
                }}
                disabled={isModalLoading}
              >
                {t("common.cancel", locale)}
              </Button>
              <Button
                variant="default"
                onClick={async () => {
                  if (
                    !multiDayModalUser ||
                    !selectedWorkItem ||
                    selectedDays.size === 0
                  ) {
                    return;
                  }

                  setIsModalLoading(true);

                  try {
                    // 사용자 정보 조회
                    const userResponse = await fetch(
                      `/api/stores/${storeId}/users/${multiDayModalUser.userId}`
                    );
                    const userResult = await userResponse.json();

                    if (!userResult.success || !userResult.data) {
                      alert(t("schedule.scheduleAddError", locale));
                      setIsModalLoading(false);
                      return;
                    }

                    const userData = userResult.data;
                    const selectedItem = workItems.find(
                      (item) => item.id === selectedWorkItem
                    );

                    if (!selectedItem) {
                      alert(t("schedule.scheduleAddError", locale));
                      setIsModalLoading(false);
                      return;
                    }

                    const startTime = selectedItem.start_min
                      ? formatTimeFromMinutes(selectedItem.start_min)
                      : "09:00";
                    const endTime = selectedItem.end_min
                      ? formatTimeFromMinutes(selectedItem.end_min)
                      : "18:00";

                    // 각 요일별 경고 수집
                    const warnings: typeof multiDayWarnings = [];
                    const selectedDaysArray = Array.from(selectedDays);
                    const modalUser = users.find(
                      (user) => user.id === multiDayModalUser.userId
                    );

                    for (const dateStr of selectedDaysArray) {
                      const dayWarnings: Array<{
                        type:
                          | "DESIRED_HOURS"
                          | "DIFFICULT_DAY"
                          | "MAX_STAFF"
                          | "UNAVAILABLE"
                          | "CROSS_STORE_CONFLICT";
                        data: any;
                      }> = [];

                      // UNAVAILABLE 체크
                      const availability = getAvailabilityForUserDate(
                        multiDayModalUser.userId,
                        dateStr
                      );
                      if (availability) {
                        dayWarnings.push({
                          type: "UNAVAILABLE",
                          data: {
                            reason: availability.reason,
                          },
                        });
                      }

                      const crossStoreConflicts =
                        getCrossStoreConflictsForUserDate(
                          modalUser?.authUserId,
                          dateStr,
                          startTime,
                          endTime
                        );
                      if (crossStoreConflicts.length > 0) {
                        dayWarnings.push({
                          type: "CROSS_STORE_CONFLICT",
                          data: {
                            conflicts: crossStoreConflicts,
                          },
                        });
                      }

                      // DIFFICULT_DAY 체크
                      const scheduleDate = parseLocalDate(dateStr);
                      const scheduleWeekday = scheduleDate.getDay();
                      const preferredWeekdays =
                        userData.preferredWeekdays || [];
                      const isDifficultDay = preferredWeekdays.some(
                        (pw: { weekday: number; is_preferred: boolean }) =>
                          pw.weekday === scheduleWeekday &&
                          pw.is_preferred === true
                      );

                      if (isDifficultDay) {
                        const weekdayNames = [
                          t("user.weekdays.sunday", locale),
                          t("user.weekdays.monday", locale),
                          t("user.weekdays.tuesday", locale),
                          t("user.weekdays.wednesday", locale),
                          t("user.weekdays.thursday", locale),
                          t("user.weekdays.friday", locale),
                          t("user.weekdays.saturday", locale),
                        ];
                        dayWarnings.push({
                          type: "DIFFICULT_DAY",
                          data: {
                            difficultDayName: weekdayNames[scheduleWeekday],
                            weekday: scheduleWeekday,
                          },
                        });
                      }

                      // MAX_STAFF 체크
                      const scheduleDay = weekDays.find(
                        (day) => format(day, "yyyy-MM-dd") === dateStr
                      );
                      if (scheduleDay) {
                        const {
                          morning: currentMorning,
                          afternoon: currentAfternoon,
                        } = getShiftCounts(scheduleDay);

                        const startMinForShift =
                          parseInt(startTime.split(":")[0]) * 60 +
                          parseInt(startTime.split(":")[1]);
                        const isMorningShift =
                          startMinForShift < shiftBoundaryTimeMin;

                        const newMorningCount = isMorningShift
                          ? currentMorning + 1
                          : currentMorning;
                        const newAfternoonCount = !isMorningShift
                          ? currentAfternoon + 1
                          : currentAfternoon;

                        if (
                          maxMorningStaff > 0 &&
                          newMorningCount > maxMorningStaff
                        ) {
                          dayWarnings.push({
                            type: "MAX_STAFF",
                            data: {
                              shiftType: "morning",
                              currentStaff: currentMorning,
                              maxStaff: maxMorningStaff,
                            },
                          });
                        }

                        if (
                          maxAfternoonStaff > 0 &&
                          newAfternoonCount > maxAfternoonStaff
                        ) {
                          dayWarnings.push({
                            type: "MAX_STAFF",
                            data: {
                              shiftType: "afternoon",
                              currentStaff: currentAfternoon,
                              maxStaff: maxAfternoonStaff,
                            },
                          });
                        }
                      }

                      if (dayWarnings.length > 0) {
                        warnings.push({
                          date: dateStr,
                          warnings: dayWarnings,
                        });
                      }
                    }

                    // DESIRED_HOURS 체크 (모든 선택된 요일의 시간 합산)
                    // desiredWeeklyHours가 없으면 기본값 40으로 설정
                    const desiredHours = userData.desiredWeeklyHours || 40;

                    if (selectedDaysArray.length > 0) {
                      const unpaidBreakMin =
                        selectedItem?.unpaid_break_min || 0;
                      const newHoursPerDay =
                        Math.round(
                          (calculatePaidMinutes(
                            startTime,
                            endTime,
                            unpaidBreakMin
                          ) /
                            60) *
                            10
                        ) / 10;

                      // 현재 등록되어 있는 스케줄 시간 포함
                      const currentHours = getUserTotalHours(
                        multiDayModalUser.userId
                      );
                      const totalNewHours =
                        newHoursPerDay * selectedDaysArray.length;
                      const totalHours = currentHours + totalNewHours;

                      if (totalHours > desiredHours) {
                        // 각 요일별로 DESIRED_HOURS 경고 추가
                        selectedDaysArray.forEach((dateStr) => {
                          const existingWarning = warnings.find(
                            (w) => w.date === dateStr
                          );
                          if (existingWarning) {
                            existingWarning.warnings.push({
                              type: "DESIRED_HOURS",
                              data: {
                                currentHours,
                                desiredHours,
                                newHours: newHoursPerDay,
                                totalHours,
                              },
                            });
                          } else {
                            warnings.push({
                              date: dateStr,
                              warnings: [
                                {
                                  type: "DESIRED_HOURS",
                                  data: {
                                    currentHours,
                                    desiredHours,
                                    newHours: newHoursPerDay,
                                    totalHours,
                                  },
                                },
                              ],
                            });
                          }
                        });
                      }
                    }

                    // 경고가 있으면 확인 모달 표시
                    if (warnings.length > 0) {
                      const hasBlockingConflict = warnings.some((warning) =>
                        warning.warnings.some(
                          (item) => item.type === "CROSS_STORE_CONFLICT"
                        )
                      );
                      setWarningData({
                        type: "MULTI_DAY",
                        userName: multiDayModalUser.userName,
                        multiDayWarnings: warnings,
                        blocking: hasBlockingConflict,
                      });
                      if (!hasBlockingConflict) {
                        setPendingScheduleData({
                          requestData: {
                            multiDay: true,
                            store_id: storeId,
                            user_id: multiDayModalUser.userId,
                            work_item_id: selectedWorkItem,
                            start_time: startTime,
                            end_time: endTime,
                            selectedDays: selectedDaysArray,
                          },
                          existingAssignment: undefined,
                        });
                      } else {
                        setPendingScheduleData(null);
                      }
                      setShowWarningDialog(true);
                      setIsModalLoading(false);
                      return;
                    }

                    // 경고가 없으면 바로 일괄 등록
                    const promises = selectedDaysArray.map((dateStr) => {
                      const requestData = {
                        store_id: storeId,
                        user_id: multiDayModalUser.userId,
                        work_item_id: selectedWorkItem,
                        date: dateStr,
                        start_time: startTime,
                        end_time: endTime,
                      };

                      return fetch("/api/schedule/assignments", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                        },
                        body: JSON.stringify(requestData),
                      });
                    });

                    const results = await Promise.allSettled(promises);
                    const failed = results.filter(
                      (r) => r.status === "rejected"
                    );

                    if (failed.length > 0) {
                      alert(
                        `${t("schedule.scheduleAddError", locale)}: ${
                          failed.length
                        }개 실패`
                      );
                    } else {
                      if (onScheduleChange) {
                        onScheduleChange();
                      }
                      setIsMultiDayModalOpen(false);
                      setSelectedDays(new Set());
                      setMultiDayWarnings([]);
                      setSelectedWorkItem("");
                    }
                  } catch (error) {
                    console.error("복수 요일 스케줄 등록 오류:", error);
                    alert(t("schedule.scheduleAddError", locale));
                  } finally {
                    setIsModalLoading(false);
                  }
                }}
                disabled={
                  isModalLoading || !selectedWorkItem || selectedDays.size === 0
                }
              >
                {isModalLoading
                  ? t("schedule.processing", locale)
                  : t("schedule.register", locale)}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isUserDetailModalOpen}
        onOpenChange={(open) => setIsUserDetailModalOpen(open)}
      >
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {multiDayModalUser && (
                <>
                  {multiDayModalUser.userName} - {t("user.detail", locale)}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          {multiDayModalUser && (
            <UserWorkPreferencesEditor
              storeId={storeId}
              userId={multiDayModalUser.userId}
              locale={locale}
              mode="modal"
              onClose={() => setIsUserDetailModalOpen(false)}
              onSaved={(summary) => {
                syncUserWeekdayPreferenceMaps(summary);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* 요일 선호 설정 모달 */}
      <Dialog
        open={isWeekdayPreferenceModalOpen}
        onOpenChange={(open) => {
          if (!isWeekdayPreferenceSaving) {
            setIsWeekdayPreferenceModalOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {weekdayPreferenceUser
                ? `${weekdayPreferenceUser.userName} - ${t(
                    "schedule.weekdayPreferences.title",
                    locale
                  )}`
                : t("schedule.weekdayPreferences.title", locale)}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t("schedule.weekdayPreferences.description", locale)}
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  {t("schedule.weekdayPreferences.preferredDays", locale)}
                </p>
                {weekdayOptions.map((day) => (
                  <div key={`preferred-${day.weekday}`} className="flex items-center space-x-2">
                    <Checkbox
                      id={`preferred-${day.weekday}`}
                      checked={preferredWeekdays.has(day.weekday)}
                      disabled={isWeekdayPreferenceSaving}
                      onCheckedChange={(checked) =>
                        handlePreferredDayToggle(day.weekday, checked === true)
                      }
                    />
                    <Label htmlFor={`preferred-${day.weekday}`}>{day.label}</Label>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">
                  {t("schedule.weekdayPreferences.difficultDays", locale)}
                </p>
                {weekdayOptions.map((day) => (
                  <div key={`difficult-${day.weekday}`} className="flex items-center space-x-2">
                    <Checkbox
                      id={`difficult-${day.weekday}`}
                      checked={difficultWeekdays.has(day.weekday)}
                      disabled={isWeekdayPreferenceSaving}
                      onCheckedChange={(checked) =>
                        handleDifficultDayToggle(day.weekday, checked === true)
                      }
                    />
                    <Label htmlFor={`difficult-${day.weekday}`}>{day.label}</Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={isWeekdayPreferenceSaving}
                onClick={() => setIsWeekdayPreferenceModalOpen(false)}
              >
                {t("common.cancel", locale)}
              </Button>
              <Button
                disabled={isWeekdayPreferenceSaving}
                onClick={saveWeekdayPreferences}
              >
                {isWeekdayPreferenceSaving && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {t("common.save", locale)}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Week Select Dialog */}
      <Dialog open={weekPickerOpen} onOpenChange={setWeekPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("schedule.chooseWeek", locale)}</DialogTitle>
          </DialogHeader>
          <Select value={pendingWeekValue} onValueChange={setPendingWeekValue}>
            <SelectTrigger>
              <SelectValue placeholder={t("schedule.selectWeek", locale)} />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 25 }, (_, i) => {
                const offset = i - 12;
                const weekDate = addWeeks(currentWeek, offset);
                const optionWeekStart = startOfWeek(weekDate, {
                  weekStartsOn: 1,
                });
                const optionWeekEnd = endOfWeek(weekDate, {
                  weekStartsOn: 1,
                });
                const optionValue = format(optionWeekStart, "yyyy-MM-dd");

                return (
                  <SelectItem key={optionValue} value={optionValue}>
                    {formatWeekRangeWithMeta(optionWeekStart, optionWeekEnd)}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setWeekPickerOpen(false)}>
              {t("common.cancel", locale)}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                onGoToCurrentWeek?.();
                setWeekPickerOpen(false);
              }}
            >
              {t("schedule.currentWeek", locale)}
            </Button>
            <Button
              onClick={() => {
                if (!onSelectWeek || !pendingWeekValue) return;
                const [year, month, day] = pendingWeekValue.split("-").map(Number);
                onSelectWeek(new Date(year, month - 1, day));
                setWeekPickerOpen(false);
              }}
            >
              {t("common.confirm", locale)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Copy Week Dialog */}
      <Dialog open={copyDialogOpen} onOpenChange={setCopyDialogOpen}>
        <DialogContent
          className="max-h-[90vh] w-[95vw] max-w-[1200px] overflow-y-auto"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("schedule.copyWeek", locale)}</DialogTitle>
            <DialogDescription>
              {t("schedule.importDescription", locale)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <div className="text-muted-foreground">
                {t("schedule.copyTargetWeek", locale)}
              </div>
              <div className="font-medium mt-1">
                {formatWeekRangeWithMeta(weekStart, weekEnd)}
              </div>
            </div>

            <div>
              <Label className="mb-2 block">
                {t("schedule.selectWeekToCopy", locale)}
              </Label>
              <WeekSelectionCalendar
                locale={locale}
                selectedWeeks={selectedSourceWeek ? [selectedSourceWeek] : []}
                onSelectedWeeksChange={(weeks) =>
                  setSelectedSourceWeek(weeks[0] || null)
                }
                selectionMode="single"
                initialMonth={subWeeks(currentWeek, 1)}
                selectionLabel={t("schedule.selectWeekToCopy", locale)}
                disabledWeekStarts={[currentWeek]}
              />
            </div>

            {selectedSourceWeek && (
              <div className="space-y-2">
                <Label>{t("schedule.copyPreviewTitle", locale)}</Label>
                <div className="rounded-md border p-2">
                  {sourceWeekPreviewLoading ? (
                    <div className="text-sm text-muted-foreground py-4 text-center">
                      {t("schedule.copyPreviewLoading", locale)}
                    </div>
                  ) : sourceWeekPreviewError ? (
                    <div className="text-sm text-destructive py-4 text-center">
                      {sourceWeekPreviewError}
                    </div>
                  ) : (() => {
                      const previewWeekStart = startOfWeek(selectedSourceWeek, {
                        weekStartsOn: 1,
                      });
                      const previewWeekEnd = endOfWeek(selectedSourceWeek, {
                        weekStartsOn: 1,
                      });
                      const previewDays = eachDayOfInterval({
                        start: previewWeekStart,
                        end: previewWeekEnd,
                      });
                      const previewUserMap = new Map<
                        string,
                        { id: string; name: string }
                      >();

                      sourceWeekPreviewAssignments.forEach((a) => {
                        if (!previewUserMap.has(a.userId)) {
                          const storeUser = storeUsers.find(
                            (u) => u.id === a.userId
                          );
                          const candidateName =
                            a.userName?.trim() ||
                            storeUser?.name?.trim() ||
                            storeUser?.email?.trim() ||
                            "";
                          const displayName =
                            !candidateName ||
                            candidateName === "Unknown" ||
                            candidateName === "Unknown User"
                              ? a.userId
                              : candidateName;
                          previewUserMap.set(a.userId, {
                            id: a.userId,
                            name: displayName,
                          });
                        }
                      });

                      const previewUsers = Array.from(previewUserMap.values()).sort(
                        (a, b) => a.name.localeCompare(b.name)
                      );

                      if (previewUsers.length === 0) {
                        return (
                          <div className="text-sm text-muted-foreground py-4 text-center">
                            {t("schedule.copyPreviewEmpty", locale)}
                          </div>
                        );
                      }

                      if (isMobile) {
                        return (
                          <div className="overflow-x-auto -mx-1">
                            <div className="min-w-full px-1">
                              <div className="grid grid-cols-[40px_repeat(7,minmax(0,1fr))] gap-px mb-0.5">
                                <div className="min-w-0 p-px text-[9px] font-semibold text-muted-foreground bg-muted/50 border rounded-sm">
                                  {t("schedule.user", locale)}
                                </div>
                                {previewDays.map((day) => (
                                  <div
                                    key={format(day, "yyyy-MM-dd")}
                                    className="min-w-0 p-px text-center border rounded-sm bg-muted/50"
                                  >
                                    <div className="text-[9px] font-semibold">
                                      {formatWeekday(day)}
                                    </div>
                                    <div className="text-[8px] text-muted-foreground">
                                      {formatDate(day)}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {previewUsers.map((user) => (
                                <div
                                  key={user.id}
                                  className="grid grid-cols-[40px_repeat(7,minmax(0,1fr))] gap-px mb-px"
                                >
                                  <div className="min-w-0 p-px border rounded-sm bg-muted/50">
                                    <div className="text-[9px] font-medium leading-tight truncate">
                                      {formatMobileUserName(user.name)}
                                    </div>
                                  </div>

                                  {previewDays.map((day) => {
                                    const dayStr = format(day, "yyyy-MM-dd");
                                    const dayAssignments =
                                      sourceWeekPreviewAssignments.filter(
                                        (a) =>
                                          a.userId === user.id &&
                                          a.date === dayStr
                                      );

                                    return (
                                      <div
                                        key={`${user.id}-${dayStr}`}
                                        className="min-w-0 p-px border rounded-sm min-h-[48px]"
                                      >
                                        {dayAssignments.length > 0 ? (
                                          <div className="space-y-px">
                                            {dayAssignments.map((a) => (
                                              <div
                                                key={a.id}
                                                className="p-px rounded-sm bg-blue-100 text-blue-800"
                                              >
                                                <div className="text-[8px] font-medium truncate leading-tight">
                                                  {a.workItemName.slice(0, 3)}
                                                </div>
                                                <div className="text-[7px] opacity-80 leading-tight">
                                                  {formatTime(a.startTime)}-{formatTime(a.endTime)}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        ) : (
                                          <div className="h-full flex items-center justify-center text-[8px] text-muted-foreground opacity-50">
                                            -
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="overflow-x-auto">
                          <div className="min-w-[720px]">
                            <div className="grid grid-cols-8 gap-1 mb-1">
                              <div className="p-1 text-xs font-semibold text-muted-foreground bg-muted/50 border rounded">
                                {t("schedule.user", locale)}
                              </div>
                              {previewDays.map((day) => (
                                <div
                                  key={format(day, "yyyy-MM-dd")}
                                  className="p-1 text-center border rounded bg-muted/50"
                                >
                                  <div className="text-xs font-semibold">
                                    {formatWeekday(day)}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground">
                                    {formatDate(day)}
                                  </div>
                                </div>
                              ))}
                            </div>
                            {previewUsers.map((user) => (
                              <div
                                key={user.id}
                                className="grid grid-cols-8 gap-1 mb-1"
                              >
                                <div className="p-1 text-xs border rounded bg-muted/30 truncate">
                                  {user.name}
                                </div>
                                {previewDays.map((day) => {
                                  const dayStr = format(day, "yyyy-MM-dd");
                                  const dayAssignments =
                                    sourceWeekPreviewAssignments.filter(
                                      (a) =>
                                        a.userId === user.id && a.date === dayStr
                                    );

                                  return (
                                    <div
                                      key={`${user.id}-${dayStr}`}
                                      className="p-1 border rounded min-h-[48px]"
                                    >
                                      {dayAssignments.length > 0 ? (
                                        <div className="space-y-1">
                                          {dayAssignments.map((a) => (
                                            <div
                                              key={a.id}
                                              className="text-[10px] leading-tight rounded px-1 py-0.5 bg-blue-100 text-blue-800"
                                            >
                                              <div className="truncate">
                                                {a.workItemName}
                                              </div>
                                              <div className="opacity-80">
                                                {formatTime(a.startTime)}-{formatTime(a.endTime)}
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <div className="h-full flex items-center justify-center text-[10px] text-muted-foreground">
                                          -
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                </div>
              </div>
            )}

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t("schedule.copyWarning", locale)}</AlertTitle>
              <AlertDescription>
                {t("schedule.copyConfirmDescription", locale)}
              </AlertDescription>
            </Alert>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCopyDialogOpen(false);
                  setSelectedSourceWeek(null);
                }}
              >
                {t("common.cancel", locale)}
              </Button>
              <Button
                onClick={() => {
                  if (!selectedSourceWeek) {
                    toast({
                      title: t("common.error", locale),
                      description: t("schedule.selectWeekToCopy", locale),
                      variant: "destructive",
                    });
                    return;
                  }
                  setCopyWarningDialogOpen(true);
                }}
                disabled={
                  !selectedSourceWeek ||
                  sourceWeekPreviewLoading ||
                  Boolean(sourceWeekPreviewError) ||
                  sourceWeekPreviewAssignments.length === 0 ||
                  isCopying
                }
              >
                {t("schedule.copyWeek", locale)}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Copy Warning Dialog */}
      <Dialog
        open={copyWarningDialogOpen}
        onOpenChange={setCopyWarningDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("schedule.copyConfirm", locale)}</DialogTitle>
            <DialogDescription>
              {t("schedule.copyConfirmDescription", locale)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t("schedule.copyWarning", locale)}</AlertTitle>
              <AlertDescription>
                {t("schedule.copyConfirmDescription", locale)}
              </AlertDescription>
            </Alert>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCopyWarningDialogOpen(false);
                }}
              >
                {t("common.cancel", locale)}
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  if (!selectedSourceWeek) return;

                  setIsCopying(true);
                  try {
                    await requestWeekCopy(selectedSourceWeek, currentWeek);
                    toast({
                      title: t("schedule.copySuccess", locale),
                      description: t("availability.success", locale),
                    });
                    onScheduleChange?.();
                    setCopyDialogOpen(false);
                    setCopyWarningDialogOpen(false);
                    setSelectedSourceWeek(null);
                  } catch (error) {
                    console.error("스케줄 복사 오류:", error);
                    toast({
                      title: t("common.error", locale),
                      description: getWeekCopyErrorMessage(error),
                      variant: "destructive",
                    });
                  } finally {
                    setIsCopying(false);
                  }
                }}
                disabled={isCopying}
              >
                {isCopying && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isCopying
                  ? t("schedule.processing", locale)
                  : t("schedule.copyWeek", locale)}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={applyDialogOpen} onOpenChange={setApplyDialogOpen}>
        <DialogContent
          className="max-h-[90vh] w-[95vw] max-w-2xl overflow-y-auto"
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>
              {t("schedule.applyToFutureWeeks", locale)}
            </DialogTitle>
            <DialogDescription>
              {t("schedule.applyDescription", locale)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <div className="text-muted-foreground">
                {t("schedule.applySourceWeek", locale)}
              </div>
              <div className="mt-1 font-medium">
                {formatWeekRangeWithMeta(weekStart, weekEnd)}
              </div>
            </div>

            {!hasCurrentWeekSchedule && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>
                  {t("schedule.applyEmptySource", locale)}
                </AlertTitle>
              </Alert>
            )}

            <div>
              <Label className="mb-2 block">
                {t("schedule.selectTargetWeeks", locale)}
              </Label>
              <WeekSelectionCalendar
                locale={locale}
                selectedWeeks={selectedTargetWeeks}
                onSelectedWeeksChange={setSelectedTargetWeeks}
                selectionMode="multiple"
                initialMonth={addWeeks(currentWeek, 1)}
                selectionLabel={t("schedule.selectTargetWeeks", locale)}
                minWeekStart={addWeeks(currentWeek, 1)}
              />
            </div>

            {selectedTargetWeeks.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label>{t("schedule.selectedTargetWeeks", locale)}</Label>
                  <span className="text-sm text-muted-foreground">
                    {t("schedule.selectedWeekCount", locale, {
                      count: selectedTargetWeeks.length,
                    })}
                  </span>
                </div>
                <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-2">
                  {selectedTargetWeeks.map((targetWeek) => {
                    const targetWeekStart = startOfWeek(targetWeek, {
                      weekStartsOn: 1,
                    });
                    const targetWeekEnd = endOfWeek(targetWeek, {
                      weekStartsOn: 1,
                    });
                    const targetKey = format(targetWeekStart, "yyyy-MM-dd");

                    return (
                      <div
                        key={targetKey}
                        className="flex min-h-[44px] items-center justify-between gap-2 rounded-md bg-muted/50 px-3"
                      >
                        <span className="text-sm font-medium">
                          {formatWeekRangeWithMeta(
                            targetWeekStart,
                            targetWeekEnd
                          )}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-11 w-11 shrink-0 p-0 touch-manipulation"
                          onClick={() =>
                            setSelectedTargetWeeks((weeks) =>
                              weeks.filter(
                                (week) =>
                                  format(
                                    startOfWeek(week, { weekStartsOn: 1 }),
                                    "yyyy-MM-dd"
                                  ) !== targetKey
                              )
                            )
                          }
                          aria-label={`${t("common.delete", locale)}: ${formatWeekRangeWithMeta(
                            targetWeekStart,
                            targetWeekEnd
                          )}`}
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t("schedule.applyWarning", locale)}</AlertTitle>
              <AlertDescription>
                {t("schedule.applyWarningDescription", locale)}
              </AlertDescription>
            </Alert>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setApplyDialogOpen(false);
                  setSelectedTargetWeeks([]);
                }}
              >
                {t("common.cancel", locale)}
              </Button>
              <Button
                onClick={() => setApplyWarningDialogOpen(true)}
                disabled={
                  !hasCurrentWeekSchedule ||
                  selectedTargetWeeks.length === 0 ||
                  isApplyingSchedule
                }
              >
                {t("schedule.applyAction", locale, {
                  count: selectedTargetWeeks.length,
                })}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={applyWarningDialogOpen}
        onOpenChange={setApplyWarningDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("schedule.applyConfirm", locale, {
                count: selectedTargetWeeks.length,
              })}
            </DialogTitle>
            <DialogDescription>
              {t("schedule.applyWarningDescription", locale)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t("schedule.applyWarning", locale)}</AlertTitle>
              <AlertDescription>
                {t("schedule.applyWarningDescription", locale)}
              </AlertDescription>
            </Alert>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setApplyWarningDialogOpen(false)}
                disabled={isApplyingSchedule}
              >
                {t("common.cancel", locale)}
              </Button>
              <Button
                variant="destructive"
                onClick={applyScheduleToSelectedWeeks}
                disabled={
                  !hasCurrentWeekSchedule ||
                  selectedTargetWeeks.length === 0 ||
                  isApplyingSchedule
                }
              >
                {isApplyingSchedule && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isApplyingSchedule
                  ? t("schedule.processing", locale)
                  : t("schedule.applyAction", locale, {
                      count: selectedTargetWeeks.length,
                    })}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
