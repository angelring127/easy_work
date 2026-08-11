/* Hallmark · pre-emit critique: P5 H5 E4 S5 R5 V5 · genre: modern-minimal · macrostructure: Workbench · theme: Workeasy locked · nav: existing app shell · footer: none · contrast: pass · responsive: pass */
"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleOff,
  Clock3,
  Loader2,
  Mail,
  RefreshCw,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { t, type Locale } from "@/lib/i18n";

interface DashboardShift {
  id: string;
  userId: string;
  userName: string | null;
  workItemName: string | null;
  startTime: string;
  endTime: string;
  status: string;
  paidHours: number;
}

interface DashboardCoverageWarning {
  segmentId: string;
  segmentName: string;
  startMin: number;
  endMin: number;
  requiredHeadcount: number;
  assignedHeadcount: number;
  missingRoleNames: string[];
}

interface DashboardDay {
  date: string;
  status: "covered" | "warning" | "closed";
  assignedStaff: number;
  shiftCount: number;
  scheduledHours: number;
  shifts: DashboardShift[];
  warnings: DashboardCoverageWarning[];
}

interface DashboardWorkload {
  userId: string;
  userName: string | null;
  hours: number;
  desiredHours: number | null;
  status: "over" | "onTarget" | "under" | "unset";
}

interface DashboardOverviewData {
  period: { from: string; to: string; today: string };
  permissions: { isManager: boolean };
  summary: {
    coveredSegments: number;
    totalSegments: number;
    warningCount: number;
    scheduledHours: number;
  };
  days: DashboardDay[];
  workload: DashboardWorkload[];
  activeStaff: number;
  pendingInvitations: number;
  today: DashboardDay | null;
}

interface OperationsDashboardProps {
  locale: Locale;
  storeId?: string;
  storeName?: string;
}

const localeTags: Record<Locale, string> = {
  en: "en-CA",
  ko: "ko-KR",
  ja: "ja-JP",
};

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCurrentWeek() {
  const today = new Date();
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - mondayOffset
  );
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6
  );
  return {
    from: toDateKey(monday),
    to: toDateKey(sunday),
    today: toDateKey(today),
  };
}

function parseDate(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatMinutes(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function formatTime(time: string): string {
  return time.slice(0, 5);
}

function StatusLabel({
  status,
  locale,
}: {
  status: DashboardDay["status"];
  locale: Locale;
}) {
  if (status === "warning") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        {t("dashboard.overview.status.warning", locale)}
      </span>
    );
  }
  if (status === "closed") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <CircleOff className="h-3.5 w-3.5" aria-hidden="true" />
        {t("dashboard.overview.status.closed", locale)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      {t("dashboard.overview.status.covered", locale)}
    </span>
  );
}

function ShiftList({
  shifts,
  locale,
  compact = false,
}: {
  shifts: DashboardShift[];
  locale: Locale;
  compact?: boolean;
}) {
  if (shifts.length === 0) {
    return (
      <p className="py-5 text-center text-sm text-muted-foreground">
        {t("dashboard.overview.noShifts", locale)}
      </p>
    );
  }

  return (
    <div className="divide-y">
      {shifts.map((shift) => (
        <div key={shift.id} className={cn("py-3", compact && "py-2.5")}>
          <div
            className={cn(
              "flex min-w-0 items-start justify-between gap-2",
              compact && "flex-col gap-1"
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {shift.userName || t("dashboard.overview.teamMember", locale)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {shift.workItemName || t("dashboard.overview.workItem", locale)}
              </p>
            </div>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {formatTime(shift.startTime)}–{formatTime(shift.endTime)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function WarningList({
  warnings,
  locale,
}: {
  warnings: DashboardCoverageWarning[];
  locale: Locale;
}) {
  if (warnings.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 border-t pt-3">
      {warnings.map((warning) => (
        <div key={warning.segmentId} className="rounded-md bg-amber-50 p-2.5">
          <p className="text-xs font-medium text-amber-900">
            {warning.segmentName} · {formatMinutes(warning.startMin)}–
            {formatMinutes(warning.endMin)}
          </p>
          <p className="mt-1 text-xs text-amber-800">
            {t("dashboard.overview.coverageAttentionDetail", locale, {
              assigned: warning.assignedHeadcount,
              required: warning.requiredHeadcount,
            })}
          </p>
          {warning.missingRoleNames.length > 0 && (
            <p className="mt-1 text-xs text-amber-800">
              {t("dashboard.overview.missingRoles", locale, {
                roles: warning.missingRoleNames.join(", "),
              })}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export function OperationsDashboard({
  locale,
  storeId,
  storeName,
}: OperationsDashboardProps) {
  const router = useRouter();
  const period = useMemo(() => getCurrentWeek(), []);
  const [selectedDate, setSelectedDate] = useState(period.today);
  const overviewQuery = useQuery({
    queryKey: ["dashboard-overview", storeId, period.from, period.to],
    queryFn: async () => {
      const params = new URLSearchParams({
        store_id: storeId || "",
        from: period.from,
        to: period.to,
        today: period.today,
      });
      const response = await fetch(`/api/dashboard/overview?${params}`);
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "DASHBOARD_OVERVIEW_LOAD_FAILED");
      }
      return result.data as DashboardOverviewData;
    },
    enabled: Boolean(storeId),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const data = overviewQuery.data;
  const isManager = data?.permissions.isManager || false;
  const selectedDay =
    data?.days.find((day) => day.date === selectedDate) || data?.days[0] || null;
  const weekFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(localeTags[locale], {
        month: "short",
        day: "numeric",
      }),
    [locale]
  );
  const dayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(localeTags[locale], {
        weekday: "short",
      }),
    [locale]
  );
  const selectedDayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(localeTags[locale], {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
    [locale]
  );
  const overTargetUsers = data?.workload.filter((item) => item.status === "over") || [];

  if (!storeId) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          {t("schedule.noStoreSelected", locale)}
        </CardContent>
      </Card>
    );
  }

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-lg border bg-muted/50 motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="flex min-h-80 items-center justify-center rounded-lg border bg-card">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground motion-reduce:animate-none" />
          <span className="sr-only">{t("common.loading", locale)}</span>
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || !data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
          <div>
            <p className="font-medium">{t("dashboard.overview.loadError", locale)}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("dashboard.overview.loadErrorDescription", locale)}
            </p>
          </div>
          <Button variant="outline" onClick={() => overviewQuery.refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("dashboard.overview.retry", locale)}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const today = data.today;
  const totalShiftCount = data.days.reduce((total, day) => total + day.shiftCount, 0);
  const nextShift = data.days
    .filter((day) => day.date >= data.period.today)
    .flatMap((day) => day.shifts)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            {t("dashboard.overview.title", locale)}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isManager
              ? t("dashboard.overview.subtitleManager", locale, {
                  store: storeName || "",
                })
              : t("dashboard.overview.subtitleStaff", locale, {
                  store: storeName || "",
                })}
          </p>
        </div>
        <p className="text-sm tabular-nums text-muted-foreground">
          {weekFormatter.format(parseDate(data.period.from))}–
          {weekFormatter.format(parseDate(data.period.to))}
        </p>
      </div>

      <section
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
        aria-label={t("dashboard.overview.weekSummary", locale)}
      >
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                {t("dashboard.overview.today", locale)}
              </p>
              <CalendarDays className="h-4 w-4 text-blue-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums">
              {today?.assignedStaff || 0}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("dashboard.overview.scheduledStaff", locale, {
                shifts: today?.shiftCount || 0,
              })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                {t("dashboard.overview.weekHours", locale)}
              </p>
              <Clock3 className="h-4 w-4 text-blue-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums">
              {data.summary.scheduledHours}
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                {t("dashboard.overview.hoursUnit", locale)}
              </span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("dashboard.overview.shiftCount", locale, {
                count: totalShiftCount,
              })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                {isManager
                  ? t("dashboard.overview.coverage", locale)
                  : t("dashboard.overview.nextShift", locale)}
              </p>
              {isManager && data.summary.warningCount > 0 ? (
                <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              )}
            </div>
            {isManager ? (
              <>
                <p className="mt-3 text-2xl font-bold tabular-nums">
                  {data.summary.totalSegments > 0
                    ? `${data.summary.coveredSegments}/${data.summary.totalSegments}`
                    : "—"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {data.summary.totalSegments > 0
                    ? t("dashboard.overview.coverageSummary", locale)
                    : t("dashboard.overview.coverageNoPattern", locale)}
                </p>
              </>
            ) : (
              <>
                <p className="mt-3 text-lg font-bold tabular-nums">
                  {nextShift
                    ? `${formatTime(nextShift.startTime)}–${formatTime(
                        nextShift.endTime
                      )}`
                    : "—"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("dashboard.overview.nextShiftDescription", locale)}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                {isManager
                  ? t("dashboard.overview.activeStaff", locale)
                  : t("dashboard.overview.weekShifts", locale)}
              </p>
              <Users className="h-4 w-4 text-blue-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums">
              {isManager ? data.activeStaff : totalShiftCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isManager
                ? t("dashboard.overview.pendingInvitations", locale, {
                    count: data.pendingInvitations,
                  })
                : t("dashboard.overview.weekShiftsDescription", locale)}
            </p>
          </CardContent>
        </Card>
      </section>

      {isManager && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
              {t("dashboard.overview.attentionTitle", locale)}
            </CardTitle>
            <CardDescription>
              {t("dashboard.overview.attentionDescription", locale)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.summary.warningCount === 0 &&
            overTargetUsers.length === 0 &&
            data.pendingInvitations === 0 ? (
              <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {t("dashboard.overview.attentionEmpty", locale)}
              </div>
            ) : (
              <div className="divide-y">
                {data.summary.warningCount > 0 && (
                  <button
                    type="button"
                    className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => router.push(`/${locale}/schedule`)}
                  >
                    <span>
                      <span className="block text-sm font-medium">
                        {t("dashboard.overview.coverageAttention", locale, {
                          count: data.summary.warningCount,
                        })}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {t("dashboard.overview.coverageAttentionAction", locale)}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
                {overTargetUsers.length > 0 && (
                  <div className="flex min-h-14 items-center justify-between gap-3 py-3">
                    <span>
                      <span className="block text-sm font-medium">
                        {t("dashboard.overview.workloadAttention", locale, {
                          count: overTargetUsers.length,
                        })}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {overTargetUsers
                          .map(
                            (item) =>
                              item.userName ||
                              t("dashboard.overview.teamMember", locale)
                          )
                          .join(", ")}
                      </span>
                    </span>
                    <Clock3 className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  </div>
                )}
                {data.pendingInvitations > 0 && (
                  <button
                    type="button"
                    className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() =>
                      router.push(`/${locale}/stores/${storeId}/users`)
                    }
                  >
                    <span>
                      <span className="block text-sm font-medium">
                        {t("dashboard.overview.invitationAttention", locale, {
                          count: data.pendingInvitations,
                        })}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {t("dashboard.overview.invitationAttentionDetail", locale)}
                      </span>
                    </span>
                    <Mail className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
          <div>
            <CardTitle className="text-lg">
              {t("dashboard.overview.scheduleTitle", locale)}
            </CardTitle>
            <CardDescription>
              {isManager
                ? t("dashboard.overview.scheduleDescriptionManager", locale)
                : t("dashboard.overview.scheduleDescriptionStaff", locale)}
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => router.push(`/${locale}/schedule`)}
          >
            {t("dashboard.overview.viewFullSchedule", locale)}
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 lg:hidden" role="tablist">
            {data.days.map((day) => {
              const date = parseDate(day.date);
              const selected = selectedDay?.date === day.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`${dayFormatter.format(date)} ${date.getDate()}`}
                  className={cn(
                    "flex h-12 min-w-0 flex-col items-center justify-center rounded-md border text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "bg-background text-muted-foreground",
                    day.status === "warning" && !selected &&
                      "border-amber-300 bg-amber-50 text-amber-800"
                  )}
                  onClick={() => setSelectedDate(day.date)}
                >
                  <span>{dayFormatter.format(date)}</span>
                  <span className="font-semibold tabular-nums">{date.getDate()}</span>
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <div className="mt-4 lg:hidden" role="tabpanel">
              <div className="flex items-center justify-between gap-3 border-b pb-3">
                <div>
                  <h3 className="font-semibold">
                    {selectedDayFormatter.format(parseDate(selectedDay.date))}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t("dashboard.overview.daySummary", locale, {
                      staff: selectedDay.assignedStaff,
                      hours: selectedDay.scheduledHours,
                    })}
                  </p>
                </div>
                {isManager && <StatusLabel status={selectedDay.status} locale={locale} />}
              </div>
              <ShiftList shifts={selectedDay.shifts} locale={locale} />
              {isManager && (
                <WarningList warnings={selectedDay.warnings} locale={locale} />
              )}
            </div>
          )}

          <div className="hidden grid-cols-7 divide-x overflow-hidden rounded-md border lg:grid">
            {data.days.map((day) => {
              const date = parseDate(day.date);
              return (
                <section key={day.date} className="min-w-0 bg-background">
                  <button
                    type="button"
                    className={cn(
                      "flex min-h-20 w-full flex-col items-start gap-1 border-b p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      day.date === data.period.today && "bg-blue-50",
                      day.status === "warning" && "bg-amber-50"
                    )}
                    onClick={() => router.push(`/${locale}/schedule`)}
                  >
                    <span className="text-sm font-semibold">
                      {dayFormatter.format(date)}
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {weekFormatter.format(date)}
                    </span>
                    {isManager && <StatusLabel status={day.status} locale={locale} />}
                  </button>
                  <div className="px-3">
                    <ShiftList shifts={day.shifts} locale={locale} compact />
                    {isManager && <WarningList warnings={day.warnings} locale={locale} />}
                  </div>
                </section>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {isManager && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {t("dashboard.overview.workloadTitle", locale)}
            </CardTitle>
            <CardDescription>
              {t("dashboard.overview.workloadDescription", locale)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {data.workload.map((item) => (
                <div
                  key={item.userId}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {item.userName || t("dashboard.overview.teamMember", locale)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.desiredHours === null
                        ? t("dashboard.overview.noTarget", locale)
                        : t("dashboard.overview.desiredHours", locale, {
                            hours: item.desiredHours,
                          })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums">
                      {item.hours} {t("dashboard.overview.hoursUnit", locale)}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "whitespace-nowrap",
                        item.status === "over" &&
                          "border-amber-300 bg-amber-50 text-amber-800",
                        item.status === "onTarget" &&
                          "border-emerald-300 bg-emerald-50 text-emerald-800"
                      )}
                    >
                      {t(`dashboard.overview.workloadStatus.${item.status}`, locale)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
