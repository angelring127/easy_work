/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
/* Hallmark · macrostructure: Workbench · theme: existing Workeasy system · contrast: pass (40–41) · slop: pass (42–45) · honest: pass (46) · chrome: pass (47) · tokens: pass (48) · responsive: pass (49) · icons: pass (30) · mobile: pass (34, 49, 50–57) */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  getWeekOfMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { t, type Locale } from "@/lib/i18n";

interface AnalyticsUserHours {
  userId: string;
  userName: string;
  hours: number;
}

interface AnalyticsDayHours {
  date: string;
  hours: number;
}

interface AnalyticsData {
  summary: {
    weeklyTotalHours: number;
    monthlyTotalHours: number;
  };
  weeklyByUser: AnalyticsUserHours[];
  monthlyByUser: AnalyticsUserHours[];
  weeklyByDay: AnalyticsDayHours[];
  period: {
    weekFrom: string;
    weekTo: string;
    monthFrom: string;
    monthTo: string;
  };
}

const localeTags: Record<Locale, string> = {
  en: "en-CA",
  ko: "ko-KR",
  ja: "ja-JP",
};

const parseDate = (date: string) => new Date(`${date}T00:00:00`);

interface WorkHoursAnalyticsPanelProps {
  locale: Locale;
  storeId?: string;
  storeName?: string;
  hasAnalyticsAccess: boolean;
  showHeader?: boolean;
}

export function WorkHoursAnalyticsPanel({
  locale,
  storeId,
  storeName,
  hasAnalyticsAccess,
  showHeader = true,
}: WorkHoursAnalyticsPanelProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [weekBaseDate, setWeekBaseDate] = useState(new Date());
  const [monthBaseDate, setMonthBaseDate] = useState(new Date());
  const [weekPickerOpen, setWeekPickerOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pendingWeekValue, setPendingWeekValue] = useState("");
  const [pendingMonthValue, setPendingMonthValue] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const weekFrom = useMemo(
    () => format(startOfWeek(weekBaseDate, { weekStartsOn: 1 }), "yyyy-MM-dd"),
    [weekBaseDate]
  );
  const weekTo = useMemo(
    () => format(endOfWeek(weekBaseDate, { weekStartsOn: 1 }), "yyyy-MM-dd"),
    [weekBaseDate]
  );
  const monthFrom = useMemo(
    () => format(startOfMonth(monthBaseDate), "yyyy-MM-dd"),
    [monthBaseDate]
  );
  const monthTo = useMemo(
    () => format(endOfMonth(monthBaseDate), "yyyy-MM-dd"),
    [monthBaseDate]
  );

  const weekOptions = useMemo(() => {
    return Array.from({ length: 25 }, (_, idx) => {
      const offset = idx - 12;
      const base = addWeeks(weekBaseDate, offset);
      const start = startOfWeek(base, { weekStartsOn: 1 });
      const end = endOfWeek(base, { weekStartsOn: 1 });
      const value = format(start, "yyyy-MM-dd");
      const month = format(start, "M");
      const week = String(getWeekOfMonth(start, { weekStartsOn: 1 }));
      const weekMeta = t("schedule.weekOfMonth", locale, { month, week });
      const label = `${weekMeta} (${format(start, "MM/dd")} - ${format(end, "MM/dd")})`;
      return { value, label };
    });
  }, [weekBaseDate, locale]);

  const monthOptions = useMemo(() => {
    return Array.from({ length: 25 }, (_, idx) => {
      const offset = idx - 12;
      const base = addMonths(monthBaseDate, offset);
      const start = startOfMonth(base);
      const value = format(start, "yyyy-MM");
      const label = `${format(start, "yyyy-MM")} (${format(
        start,
        "MM/dd"
      )} - ${format(endOfMonth(base), "MM/dd")})`;
      return { value, label };
    });
  }, [monthBaseDate]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const fetchAnalytics = async () => {
      if (!storeId) {
        setLoading(false);
        setData(null);
        return;
      }

      if (!hasAnalyticsAccess) {
        setLoading(false);
        setData(null);
        setError(t("store.noPermission", locale));
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          store_id: storeId,
          week_from: weekFrom,
          week_to: weekTo,
          month_from: monthFrom,
          month_to: monthTo,
        });

        const response = await fetch(`/api/analytics/work-hours?${params}`, {
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || t("analytics.loadError", locale));
        }

        if (active) {
          setData(result.data);
        }
      } catch (fetchError) {
        if (active && !(fetchError instanceof DOMException && fetchError.name === "AbortError")) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : t("analytics.loadError", locale)
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchAnalytics();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    storeId,
    weekFrom,
    weekTo,
    monthFrom,
    monthTo,
    locale,
    hasAnalyticsAccess,
    refreshKey,
  ]);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(localeTags[locale], {
        month: "short",
        day: "numeric",
      }),
    [locale]
  );
  const weekdayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(localeTags[locale], {
        weekday: "short",
      }),
    [locale]
  );
  const numberFormatter = useMemo(
    () =>
      new Intl.NumberFormat(localeTags[locale], {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    [locale]
  );

  const formatHours = (hours: number) =>
    t("analytics.hoursValue", locale, {
      hours: numberFormatter.format(hours),
    });

  const weeklyActiveTeam = data?.weeklyByUser.length || 0;
  const weeklyAverageHours = weeklyActiveTeam
    ? (data?.summary.weeklyTotalHours || 0) / weeklyActiveTeam
    : 0;
  const peakDay = data?.weeklyByDay.reduce<AnalyticsDayHours | null>(
    (current, item) =>
      !current || item.hours > current.hours ? item : current,
    null
  );
  const topWeeklyMember = data?.weeklyByUser[0];
  const topMonthlyMember = data?.monthlyByUser[0];
  const maxDailyHours = Math.max(
    1,
    ...(data?.weeklyByDay.map((item) => item.hours) || [])
  );
  const maxWeeklyMemberHours = Math.max(
    1,
    ...(data?.weeklyByUser.map((item) => item.hours) || [])
  );
  const teamRows = useMemo(() => {
    if (!data) return [];

    const rows = new Map<
      string,
      { userId: string; userName: string; weeklyHours: number; monthlyHours: number }
    >();

    data.monthlyByUser.forEach((item) => {
      rows.set(item.userId, {
        userId: item.userId,
        userName: item.userName,
        weeklyHours: 0,
        monthlyHours: item.hours,
      });
    });
    data.weeklyByUser.forEach((item) => {
      const existing = rows.get(item.userId);
      rows.set(item.userId, {
        userId: item.userId,
        userName: item.userName,
        weeklyHours: item.hours,
        monthlyHours: existing?.monthlyHours || 0,
      });
    });

    return Array.from(rows.values()).sort(
      (a, b) =>
        b.monthlyHours - a.monthlyHours ||
        b.weeklyHours - a.weeklyHours ||
        a.userName.localeCompare(b.userName)
    );
  }, [data]);
  const weeklyChartDays = useMemo(() => {
    if (!data) return [];

    const hoursByDate = new Map(
      data.weeklyByDay.map((item) => [item.date, item.hours])
    );
    const days: Array<{ date: string; hours: number | null }> = [];
    const periodEnd = parseDate(data.period.weekTo);

    for (
      let current = parseDate(data.period.weekFrom);
      current <= periodEnd;
      current = addDays(current, 1)
    ) {
      const date = format(current, "yyyy-MM-dd");
      days.push({ date, hours: hoursByDate.get(date) ?? null });
    }

    return days;
  }, [data]);

  return (
    <div className="space-y-4 md:space-y-6">
      {showHeader && (
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight md:text-2xl">
            {t("analytics.title", locale)}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("analytics.subtitle", locale)}
          </p>
          <p className="text-sm font-medium">
            {storeName || t("schedule.noStoreSelected", locale)}
          </p>
        </div>
      )}

      {!storeId && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            {t("schedule.noStoreSelected", locale)}
          </CardContent>
        </Card>
      )}

      {storeId && loading && (
        <div className="space-y-4" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-lg border bg-muted/50 motion-reduce:animate-none"
              />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.55fr)]">
            <div className="h-80 animate-pulse rounded-lg border bg-muted/50 motion-reduce:animate-none" />
            <div className="h-80 animate-pulse rounded-lg border bg-muted/50 motion-reduce:animate-none" />
          </div>
          <span className="sr-only">{t("common.loading", locale)}</span>
        </div>
      )}

      {storeId && !loading && error && (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <div>
              <p className="font-medium text-destructive">
                {t("analytics.loadError", locale)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("analytics.loadErrorDescription", locale)}
              </p>
              <p className="sr-only">{error}</p>
            </div>
            <Button
              variant="outline"
              onClick={() => setRefreshKey((previous) => previous + 1)}
            >
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("analytics.retry", locale)}
            </Button>
          </CardContent>
        </Card>
      )}

      {storeId && !loading && !error && data && (
        <>
          <section
            className="grid gap-4 rounded-lg border bg-card p-4 md:grid-cols-2 md:p-5"
            aria-label={t("analytics.periodControls", locale)}
          >
            <div className="min-w-0 space-y-3">
              <div>
                <p className="text-sm font-semibold">
                  {t("analytics.weekPeriod", locale)}
                </p>
                <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                  {dateFormatter.format(parseDate(data.period.weekFrom))}–
                  {dateFormatter.format(parseDate(data.period.weekTo))}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  aria-label={t("analytics.previousWeek", locale)}
                  onClick={() => setWeekBaseDate((previous) => subWeeks(previous, 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  className="h-11 min-w-0 flex-1 whitespace-nowrap"
                  onClick={() => {
                    setPendingWeekValue(
                      format(
                        startOfWeek(weekBaseDate, { weekStartsOn: 1 }),
                        "yyyy-MM-dd"
                      )
                    );
                    setWeekPickerOpen(true);
                  }}
                >
                  <CalendarDays className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("analytics.selectWeek", locale)}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  aria-label={t("analytics.nextWeek", locale)}
                  onClick={() => setWeekBaseDate((previous) => addWeeks(previous, 1))}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="min-w-0 space-y-3">
              <div>
                <p className="text-sm font-semibold">
                  {t("analytics.monthPeriod", locale)}
                </p>
                <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                  {dateFormatter.format(parseDate(data.period.monthFrom))}–
                  {dateFormatter.format(parseDate(data.period.monthTo))}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  aria-label={t("analytics.previousMonth", locale)}
                  onClick={() =>
                    setMonthBaseDate((previous) => subMonths(previous, 1))
                  }
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  className="h-11 min-w-0 flex-1 whitespace-nowrap"
                  onClick={() => {
                    setPendingMonthValue(
                      format(startOfMonth(monthBaseDate), "yyyy-MM")
                    );
                    setMonthPickerOpen(true);
                  }}
                >
                  <CalendarDays className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("analytics.selectMonth", locale)}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  aria-label={t("analytics.nextMonth", locale)}
                  onClick={() =>
                    setMonthBaseDate((previous) => addMonths(previous, 1))
                  }
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </section>

          <section
            className="grid grid-cols-2 gap-3 xl:grid-cols-4"
            aria-label={t("analytics.summary", locale)}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    {t("analytics.weeklyTotalHours", locale)}
                  </p>
                  <Clock3 className="h-4 w-4 text-blue-600" aria-hidden="true" />
                </div>
                <p className="mt-3 text-2xl font-bold tabular-nums">
                  {formatHours(data.summary.weeklyTotalHours)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("analytics.confirmedAndAssigned", locale)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    {t("analytics.monthlyTotalHours", locale)}
                  </p>
                  <TrendingUp className="h-4 w-4 text-blue-600" aria-hidden="true" />
                </div>
                <p className="mt-3 text-2xl font-bold tabular-nums">
                  {formatHours(data.summary.monthlyTotalHours)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("analytics.confirmedAndAssigned", locale)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    {t("analytics.activeTeam", locale)}
                  </p>
                  <Users className="h-4 w-4 text-blue-600" aria-hidden="true" />
                </div>
                <p className="mt-3 text-2xl font-bold tabular-nums">
                  {weeklyActiveTeam}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("analytics.activeTeamDescription", locale)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    {t("analytics.averageWeeklyHours", locale)}
                  </p>
                  <TrendingUp className="h-4 w-4 text-blue-600" aria-hidden="true" />
                </div>
                <p className="mt-3 text-2xl font-bold tabular-nums">
                  {formatHours(weeklyAverageHours)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("analytics.averageWeeklyHoursDescription", locale)}
                </p>
              </CardContent>
            </Card>
          </section>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.55fr)]">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {t("analytics.weeklyTrend", locale)}
                </CardTitle>
                <CardDescription>
                  {t("analytics.weeklyTrendDescription", locale)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.weeklyByDay.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    {t("analytics.noData", locale)}
                  </p>
                ) : (
                  <div className="grid h-56 grid-cols-7 items-end gap-1.5 sm:gap-3">
                    {weeklyChartDays.map((item) => (
                      <div
                        key={item.date}
                        className="flex h-full min-w-0 flex-col justify-end gap-2"
                      >
                        <p className="truncate text-center text-xs tabular-nums text-muted-foreground">
                          {item.hours === null ? "—" : formatHours(item.hours)}
                        </p>
                        <div
                          className={`flex h-36 items-end rounded-sm px-1 sm:px-1.5 ${
                            item.hours === null
                              ? "border border-dashed bg-transparent"
                              : "bg-muted/60"
                          }`}
                        >
                          {item.hours !== null && (
                            <div
                              className="w-full rounded-t-sm bg-blue-600"
                              style={{
                                height:
                                  item.hours === 0
                                    ? "2px"
                                    : `${Math.max(
                                        (item.hours / maxDailyHours) * 100,
                                        8
                                      )}%`,
                              }}
                              title={`${weekdayFormatter.format(
                                parseDate(item.date)
                              )}: ${formatHours(item.hours)}`}
                            />
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-medium">
                            {weekdayFormatter.format(parseDate(item.date))}
                          </p>
                          <p className="text-[11px] tabular-nums text-muted-foreground">
                            {dateFormatter.format(parseDate(item.date))}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {t("analytics.highlights", locale)}
                </CardTitle>
                <CardDescription>
                  {t("analytics.highlightsDescription", locale)}
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y">
                <div className="py-4 first:pt-0">
                  <p className="text-sm text-muted-foreground">
                    {t("analytics.peakDay", locale)}
                  </p>
                  <div className="mt-2 flex items-baseline justify-between gap-3">
                    <p className="font-semibold">
                      {peakDay && peakDay.hours > 0
                        ? dateFormatter.format(parseDate(peakDay.date))
                        : "—"}
                    </p>
                    <p className="tabular-nums text-muted-foreground">
                      {peakDay && peakDay.hours > 0
                        ? formatHours(peakDay.hours)
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="py-4">
                  <p className="text-sm text-muted-foreground">
                    {t("analytics.topWeeklyMember", locale)}
                  </p>
                  <div className="mt-2 flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-semibold">
                      {topWeeklyMember?.userName || "—"}
                    </p>
                    <p className="shrink-0 tabular-nums text-muted-foreground">
                      {topWeeklyMember ? formatHours(topWeeklyMember.hours) : "—"}
                    </p>
                  </div>
                </div>
                <div className="py-4 last:pb-0">
                  <p className="text-sm text-muted-foreground">
                    {t("analytics.topMonthlyMember", locale)}
                  </p>
                  <div className="mt-2 flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-semibold">
                      {topMonthlyMember?.userName || "—"}
                    </p>
                    <p className="shrink-0 tabular-nums text-muted-foreground">
                      {topMonthlyMember ? formatHours(topMonthlyMember.hours) : "—"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t("analytics.workloadDistribution", locale)}
              </CardTitle>
              <CardDescription>
                {t("analytics.workloadDistributionDescription", locale)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.weeklyByUser.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("analytics.noData", locale)}
                </p>
              ) : (
                <div className="space-y-4">
                  {data.weeklyByUser.map((item) => (
                    <div key={item.userId} className="space-y-2">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate font-medium">
                          {item.userName}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {formatHours(item.hours)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{
                            width: `${Math.max(
                              (item.hours / maxWeeklyMemberHours) * 100,
                              2
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t("analytics.teamComparison", locale)}
              </CardTitle>
              <CardDescription>
                {t("analytics.teamComparisonDescription", locale)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {teamRows.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("analytics.noData", locale)}
                </p>
              ) : (
                <div className="divide-y">
                  <div className="hidden grid-cols-[minmax(0,1fr)_7rem_7rem] gap-3 pb-2 text-xs font-medium text-muted-foreground sm:grid">
                    <span>{t("analytics.user", locale)}</span>
                    <span className="text-right">
                      {t("analytics.weekShort", locale)}
                    </span>
                    <span className="text-right">
                      {t("analytics.monthShort", locale)}
                    </span>
                  </div>
                  {teamRows.map((item) => (
                    <div
                      key={item.userId}
                      className="grid min-w-0 gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_7rem_7rem] sm:items-center sm:gap-3"
                    >
                      <p className="min-w-0 truncate text-sm font-medium">
                        {item.userName}
                      </p>
                      <div className="flex items-center justify-between gap-3 text-sm sm:block sm:text-right">
                        <span className="text-muted-foreground sm:hidden">
                          {t("analytics.weekShort", locale)}
                        </span>
                        <span className="tabular-nums">
                          {formatHours(item.weeklyHours)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-sm sm:block sm:text-right">
                        <span className="text-muted-foreground sm:hidden">
                          {t("analytics.monthShort", locale)}
                        </span>
                        <span className="tabular-nums">
                          {formatHours(item.monthlyHours)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog open={weekPickerOpen} onOpenChange={setWeekPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("analytics.chooseWeek", locale)}</DialogTitle>
          </DialogHeader>
          <Select value={pendingWeekValue} onValueChange={setPendingWeekValue}>
            <SelectTrigger>
              <SelectValue placeholder={t("analytics.selectWeek", locale)} />
            </SelectTrigger>
            <SelectContent>
              {weekOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWeekPickerOpen(false)}>
              {t("common.cancel", locale)}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const currentWeekStart = format(
                  startOfWeek(new Date(), { weekStartsOn: 1 }),
                  "yyyy-MM-dd"
                );
                setPendingWeekValue(currentWeekStart);
                setWeekBaseDate(new Date());
                setWeekPickerOpen(false);
              }}
            >
              {t("schedule.currentWeek", locale)}
            </Button>
            <Button
              onClick={() => {
                const [year, month, day] = pendingWeekValue.split("-").map(Number);
                setWeekBaseDate(new Date(year, month - 1, day));
                setWeekPickerOpen(false);
              }}
            >
              {t("common.confirm", locale)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={monthPickerOpen} onOpenChange={setMonthPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("analytics.chooseMonth", locale)}</DialogTitle>
          </DialogHeader>
          <Select value={pendingMonthValue} onValueChange={setPendingMonthValue}>
            <SelectTrigger>
              <SelectValue placeholder={t("analytics.selectMonth", locale)} />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMonthPickerOpen(false)}>
              {t("common.cancel", locale)}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const currentMonthStart = format(startOfMonth(new Date()), "yyyy-MM");
                setPendingMonthValue(currentMonthStart);
                setMonthBaseDate(new Date());
                setMonthPickerOpen(false);
              }}
            >
              {t("availability.currentMonth", locale)}
            </Button>
            <Button
              onClick={() => {
                const [year, month] = pendingMonthValue.split("-").map(Number);
                setMonthBaseDate(new Date(year, month - 1, 1));
                setMonthPickerOpen(false);
              }}
            >
              {t("common.confirm", locale)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
