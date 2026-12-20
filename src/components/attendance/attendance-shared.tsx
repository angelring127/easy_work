"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { t, type Locale } from "@/lib/i18n";
import {
  activeBreak,
  attendanceState,
  elapsedSeconds,
  localDateTime,
  type AttendanceEvent,
  type AttendanceAnalyticsOverview,
  type AttendanceOverview,
  type AttendanceRow,
  type AttendanceSnapshot,
} from "@/lib/attendance/model";

export const a = (
  key: string,
  locale: Locale,
  params?: Record<string, string | number>,
) => t(`attendance.${key}`, locale, params);

export class AttendanceError extends Error {
  constructor(public readonly key: string) {
    super(key);
  }
}

export function errorText(error: unknown, locale: Locale) {
  return t(
    error instanceof AttendanceError
      ? error.key
      : "attendance.error.unexpected",
    locale,
  );
}

export function useAttendance(
  storeId: string,
  date?: string,
  to?: string,
  enabled = true,
) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["attendance", storeId, user?.id, date ?? "today", to ?? "day"],
    enabled: Boolean(storeId && user?.id) && enabled,
    queryFn: async ({ signal }): Promise<AttendanceOverview> => {
      const query = new URLSearchParams({ store_id: storeId });
      if (date) query.set("date", date);
      if (to) query.set("to", to);
      const response = await fetch(`/api/attendance?${query}`, {
        signal,
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new AttendanceError(result.error);
      return result.data;
    },
    refetchInterval: to ? false : 5000,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

export function useAttendanceAnalytics(
  storeId: string | null,
  date: string,
  to: string,
  enabled: boolean,
) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["attendance", "analytics", user?.id, storeId ?? "all", date, to],
    enabled: Boolean(user?.id) && enabled,
    queryFn: async ({ signal }): Promise<AttendanceAnalyticsOverview> => {
      const query = new URLSearchParams({ scope: "analytics", date, to });
      if (storeId) query.set("store_id", storeId);
      const response = await fetch(`/api/attendance?${query}`, {
        signal,
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new AttendanceError(result.error);
      return result.data;
    },
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

export function workDuration(seconds: number | null, locale: Locale) {
  if (seconds === null) return "—";
  const minutes = Math.floor(Math.abs(seconds) / 60);
  return a("duration", locale, {
    hours: Math.floor(minutes / 60),
    minutes: minutes % 60,
  });
}

export function breakDuration(seconds: number | null, locale: Locale) {
  if (seconds === null) return "—";
  const rounded = Math.floor(Math.abs(seconds));
  const minutes = Math.floor(rounded / 60);
  return rounded % 60
    ? a("minutesSeconds", locale, { minutes, seconds: rounded % 60 })
    : a("minutes", locale, { minutes });
}

export function varianceDuration(seconds: number | null, locale: Locale) {
  if (seconds === null) return "—";
  return `${seconds > 0 ? "+" : seconds < 0 ? "−" : ""}${breakDuration(seconds, locale)}`;
}

export function punchVariance(planned: string, actual: string, locale: Locale) {
  const seconds = elapsedSeconds(planned, actual);
  return seconds === 0
    ? a("onTime", locale)
    : a(seconds < 0 ? "early" : "late", locale, {
        value: breakDuration(seconds, locale),
      });
}

export function timeLabel(
  value: string | null,
  timezone: string,
  workDate?: string,
) {
  if (!value) return "—";
  const local = localDateTime(value, timezone);
  return workDate && !local.startsWith(workDate)
    ? `${local.slice(0, 10)} ${local.slice(11, 16)}`
    : local.slice(11, 16);
}

export function timeRange(
  start: string | null,
  end: string | null,
  timezone: string,
  date?: string,
) {
  return `${timeLabel(start, timezone, date)} – ${timeLabel(end, timezone, date)}`;
}

const stateClasses = {
  normal: "bg-emerald-50 text-emerald-800 border-emerald-200",
  variance: "bg-amber-50 text-amber-900 border-amber-200",
  missingIn: "bg-red-50 text-red-800 border-red-200",
  missingOut: "bg-red-50 text-red-800 border-red-200",
  working: "bg-blue-50 text-blue-800 border-blue-200",
  onBreak: "bg-amber-50 text-amber-900 border-amber-200",
  upcoming: "bg-slate-50 text-slate-700 border-slate-200",
  unscheduled: "bg-slate-50 text-slate-700 border-slate-200",
};

export function AttendanceStatus({
  row,
  now,
  locale,
}: {
  row: AttendanceRow;
  now: number;
  locale: Locale;
}) {
  const state = attendanceState(row, now);
  const labels = [
    state,
    ...(activeBreak(row) && state !== "onBreak" ? ["onBreak"] : []),
    ...(row.adjusted ? ["adjusted"] : []),
    ...(row.reviewed ? ["reviewed"] : []),
    ...(row.request ? ["pendingRequest"] : []),
    ...(!row.planned_start && state !== "unscheduled" ? ["unscheduled"] : []),
  ];
  return (
    <div className="flex flex-wrap gap-1">
      {labels.map((label) => (
        <Badge
          key={label}
          variant="outline"
          className={`whitespace-nowrap ${stateClasses[label as keyof typeof stateClasses] ?? "bg-slate-50 text-slate-700"}`}
        >
          {a(label, locale)}
        </Badge>
      ))}
    </div>
  );
}

export function BreakList({
  row,
  timezone,
  locale,
  raw = false,
}: {
  row: AttendanceSnapshot;
  timezone: string;
  locale: Locale;
  raw?: boolean;
}) {
  if (!row.breaks.length)
    return (
      <p className="text-sm text-muted-foreground">{a("noBreaks", locale)}</p>
    );
  return (
    <ul className="divide-y text-sm">
      {row.breaks.map((entry) => {
        const end = raw ? entry.original_end_at : entry.end_at;
        return (
          <li
            key={entry.id}
            className="flex flex-wrap items-center justify-between gap-2 py-2"
          >
            <span className="font-medium tabular-nums">
              {timeRange(
                entry.start_at,
                end,
                timezone,
                localDateTime(entry.start_at, timezone).slice(0, 10),
              )}
            </span>
            <span className="text-muted-foreground">
              {end
                ? breakDuration(elapsedSeconds(entry.start_at, end), locale)
                : a(raw ? "originalMissing" : "onBreak", locale)}
              {!raw && end && !entry.original_end_at
                ? ` · ${a("adjustedEnd", locale)}`
                : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const eventLabels: Record<AttendanceEvent["kind"], string> = {
  clock_in: "eventClockIn",
  clock_out: "eventClockOut",
  break_start: "eventBreakStart",
  break_end: "eventBreakEnd",
  adjust: "eventAdjust",
  request: "eventRequest",
  reject: "eventReject",
};

export function HistoryList({
  events,
  timezone,
  locale,
  withName = false,
}: {
  events: (AttendanceEvent & { memberName?: string | null })[];
  timezone: string;
  locale: Locale;
  withName?: boolean;
}) {
  if (!events.length)
    return (
      <p className="py-3 text-sm text-muted-foreground">
        {a("noHistory", locale)}
      </p>
    );
  const describe = (snapshot: AttendanceSnapshot) =>
    `${timeRange(snapshot.clock_in_at, snapshot.clock_out_at, timezone)} · ${a("breaks", locale)} ${breakDuration(snapshot.break_seconds, locale)}`;
  return (
    <ul className="divide-y">
      {events.map((event) => (
        <li key={event.id} className="space-y-1 py-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-medium">
              {withName
                ? `${event.memberName || a("unknownMember", locale)} · `
                : ""}
              {a(eventLabels[event.kind], locale)}
            </span>
            <time className="text-xs text-muted-foreground tabular-nums">
              {localDateTime(event.recorded_at, timezone).replace("T", " ")}
            </time>
          </div>
          {event.kind === "adjust" ? (
            <p className="break-words text-xs text-muted-foreground">
              {describe(event.before_values)} → {describe(event.after_values)}
            </p>
          ) : null}
          {event.kind === "request" && event.after_values.requested ? (
            <p className="text-xs text-muted-foreground">
              {timeRange(
                event.after_values.requested.clockInAt,
                event.after_values.requested.clockOutAt,
                timezone,
              )}{" "}
              ·{" "}
              {breakDuration(event.after_values.requested.breakSeconds, locale)}
            </p>
          ) : null}
          {event.kind === "adjust" &&
          event.after_values.breaks.some(
            (entry) => entry.end_at && !entry.original_end_at,
          ) ? (
            <BreakList
              row={event.after_values}
              timezone={timezone}
              locale={locale}
            />
          ) : null}
          {event.reason ? (
            <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">
              {event.reason}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function emptyRow(
  storeId: string,
  memberId: string,
  name: string | null,
  date: string,
): AttendanceRow {
  return {
    id: null,
    store_id: storeId,
    member_id: memberId,
    member_name: name,
    assignment_id: null,
    work_date: date,
    planned_start: null,
    planned_end: null,
    planned_break_seconds: 0,
    clock_in_at: null,
    clock_out_at: null,
    break_seconds: 0,
    adjusted: false,
    reviewed: false,
    version: 0,
    breaks: [],
    history: [],
    request: null,
  };
}
