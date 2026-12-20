"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Coffee, LogIn, LogOut } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import {
  activeBreak,
  actualSeconds,
  elapsedSeconds,
  liveBreakSeconds,
  localDateTime,
  plannedSeconds,
  recordedBreakSeconds,
  rowKey,
  type AttendanceMutation,
  type AttendanceOverview,
  type AttendanceRow,
} from "@/lib/attendance/model";
import {
  a,
  AttendanceStatus,
  BreakList,
  breakDuration,
  emptyRow,
  HistoryList,
  punchVariance,
  timeLabel,
  timeRange,
  varianceDuration,
  workDuration,
} from "./attendance-shared";

interface EmployeeAttendanceProps {
  overview: AttendanceOverview;
  storeId: string;
  locale: Locale;
  now: number;
  pending: boolean;
  initialAssignment?: string;
  onPunch: (payload: Omit<AttendanceMutation, "operationId">) => void;
  onRequest: (row: AttendanceRow) => void;
}

export function EmployeeAttendance({
  overview,
  storeId,
  locale,
  now,
  pending,
  initialAssignment,
  onPunch,
  onRequest,
}: EmployeeAttendanceProps) {
  const [selected, setSelected] = useState<string | null>(
    initialAssignment ?? null,
  );
  const member = overview.members.find(
    (entry) => entry.id === overview.member_id,
  );
  const rows = overview.rows.filter(
    (entry) => entry.member_id === overview.member_id,
  );
  if (!overview.member_id)
    return (
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          {a("noMember", locale)}
        </CardContent>
      </Card>
    );
  const draft = emptyRow(
    storeId,
    overview.member_id,
    member?.name ?? null,
    overview.date,
  );
  const openShift = rows.find(
    (entry) => entry.clock_in_at && !entry.clock_out_at,
  );
  const availableRows = [...rows, draft];
  const row =
    availableRows.find(
      (entry) =>
        rowKey(entry) === selected ||
        (selected !== null && entry.assignment_id === selected),
    ) ??
    openShift ??
    rows.find((entry) => !entry.clock_in_at) ??
    rows[0] ??
    draft;
  const { timezone } = overview;
  const open = activeBreak(row);
  const rest = liveBreakSeconds(row, now);
  const worked = actualSeconds(row);
  const scheduled = plannedSeconds(row);
  const anotherOpen = Boolean(openShift && rowKey(openShift) !== rowKey(row));
  const canClockIn =
    !pending &&
    !anotherOpen &&
    !row.clock_in_at &&
    !row.clock_out_at &&
    (row.work_date === overview.today ||
      Boolean(
        row.planned_end &&
        Date.parse(row.planned_end) >= now &&
        row.work_date < overview.today,
      ));
  const isOpen = Boolean(row.clock_in_at && !row.clock_out_at);
  const punch = (action: AttendanceMutation["action"]) => {
    if (action === "clock_in" && !row.id && !row.assignment_id)
      setSelected(null);
    onPunch({
      action,
      recordId: row.id,
      assignmentId: row.assignment_id,
      version: row.version,
      memberId: row.member_id,
      date: row.work_date,
    });
  };
  const details = [
    ["plannedIn", timeLabel(row.planned_start, timezone, row.work_date)],
    [
      "actualIn",
      `${timeLabel(row.clock_in_at, timezone, row.work_date)}${row.clock_in_at && row.planned_start ? ` · ${punchVariance(row.planned_start, row.clock_in_at, locale)}` : ""}`,
    ],
    ["plannedOut", timeLabel(row.planned_end, timezone, row.work_date)],
    [
      "actualOut",
      `${timeLabel(row.clock_out_at, timezone, row.work_date)}${row.clock_out_at && row.planned_end ? ` · ${punchVariance(row.planned_end, row.clock_out_at, locale)}` : ""}`,
    ],
    [
      "plannedBreak",
      scheduled === null
        ? "—"
        : breakDuration(row.planned_break_seconds, locale),
    ],
    ["actualBreak", breakDuration(rest, locale)],
    [
      "breakGap",
      varianceDuration(
        rest === null || scheduled === null
          ? null
          : rest - row.planned_break_seconds,
        locale,
      ),
    ],
    [
      "gap",
      varianceDuration(
        worked === null || scheduled === null ? null : worked - scheduled,
        locale,
      ),
    ],
  ];

  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1.2fr_1fr]">
      <Card>
        <CardContent className="space-y-5 p-4 sm:p-6">
          <div className="space-y-1.5">
            <label htmlFor="attendance-shift" className="text-sm font-medium">
              {a("shift", locale)}
            </label>
            <select
              id="attendance-shift"
              className="min-h-11 w-full rounded-md border bg-background px-3 text-sm"
              value={rowKey(row)}
              onChange={(event) => setSelected(event.target.value)}
              disabled={pending}
            >
              {availableRows.map((entry) => (
                <option key={rowKey(entry)} value={rowKey(entry)}>
                  {entry.planned_start
                    ? `${entry.work_date} · ${timeRange(entry.planned_start, entry.planned_end, timezone, entry.work_date)}`
                    : entry.id
                      ? `${entry.work_date} · ${a("unscheduled", locale)} · ${timeRange(entry.clock_in_at, entry.clock_out_at, timezone)}`
                      : a("unscheduled", locale)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2 rounded-lg border bg-slate-50 p-5 text-center">
            <p className="text-sm text-muted-foreground">{a("now", locale)}</p>
            <p className="text-4xl font-bold tracking-tight tabular-nums">
              {localDateTime(now, timezone).slice(11, 19)}
            </p>
            <div className="flex justify-center">
              <AttendanceStatus row={row} now={now} locale={locale} />
            </div>
            {isOpen ? (
              <p className="text-sm text-muted-foreground">
                {a("elapsed", locale, {
                  value: workDuration(
                    elapsedSeconds(row.clock_in_at, now),
                    locale,
                  ),
                })}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <div className="min-w-0 space-y-1 rounded-md border p-3">
              <p className="text-sm text-muted-foreground">
                {a("schedule", locale)}
              </p>
              <p className="break-words font-semibold tabular-nums">
                {timeRange(
                  row.planned_start,
                  row.planned_end,
                  timezone,
                  row.work_date,
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {workDuration(scheduled, locale)}
              </p>
            </div>
            <div className="min-w-0 space-y-1 rounded-md border p-3">
              <p className="text-sm text-muted-foreground">
                {a("actual", locale)}
              </p>
              <p className="break-words font-semibold tabular-nums">
                {timeRange(
                  row.clock_in_at,
                  row.clock_out_at,
                  timezone,
                  row.work_date,
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {worked === null
                  ? a("incomplete", locale)
                  : workDuration(worked, locale)}
              </p>
            </div>
          </div>
          {anotherOpen ? (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
              {a("otherOpen", locale)}
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Button
              className="h-12"
              disabled={!canClockIn}
              onClick={() => punch("clock_in")}
            >
              <LogIn className="mr-2 h-4 w-4" />
              {a("clockIn", locale)}
            </Button>
            <Button
              className="h-12"
              disabled={pending || !isOpen || Boolean(open)}
              onClick={() => punch("clock_out")}
            >
              <LogOut className="mr-2 h-4 w-4" />
              {a("clockOut", locale)}
            </Button>
          </div>
          <section
            aria-label={a("breaks", locale)}
            className={`space-y-4 rounded-lg border p-4 ${open ? "border-amber-200 bg-amber-50" : "bg-slate-50"}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold">
                <Coffee className="h-4 w-4" />
                {a("breaks", locale)}
              </h2>
              <span className="text-xs text-muted-foreground">
                {a("unpaidBreak", locale)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {a("plannedBreak", locale)}
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums">
                  {scheduled === null
                    ? "—"
                    : breakDuration(row.planned_break_seconds, locale)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {a("breakTotal", locale)}
                </p>
                <p
                  className={`mt-1 text-xl font-bold tabular-nums ${open ? "text-amber-800" : ""}`}
                >
                  {breakDuration(rest, locale)}
                </p>
                {open ? (
                  <p className="text-xs text-amber-900">
                    {a("breakProgress", locale, {
                      value: breakDuration(
                        Math.max(0, elapsedSeconds(open.start_at, now)),
                        locale,
                      ),
                    })}
                  </p>
                ) : null}
              </div>
            </div>
            <BreakList row={row} timezone={timezone} locale={locale} />
            {row.adjusted && row.break_seconds !== recordedBreakSeconds(row) ? (
              <p className="text-xs text-muted-foreground">
                {a("restAdjusted", locale)}
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <Button
                className="h-11"
                variant="outline"
                disabled={pending || !isOpen || Boolean(open)}
                onClick={() => punch("break_start")}
              >
                {a("startBreak", locale)}
              </Button>
              <Button
                className="h-11"
                disabled={pending || !isOpen || !open}
                onClick={() => punch("break_end")}
              >
                {a("endBreak", locale)}
              </Button>
            </div>
            {open || !row.clock_in_at ? (
              <p className="text-xs text-muted-foreground">
                {a(open ? "finishBreak" : "breakBeforeStart", locale)}
              </p>
            ) : null}
          </section>
          <Button
            className="min-h-11 w-full"
            variant="outline"
            disabled={
              pending || Boolean(row.request) || row.work_date > overview.today
            }
            onClick={() => onRequest(row)}
          >
            {a("requestCorrection", locale)}
          </Button>
          <p className="text-xs text-muted-foreground">
            {a("missingHelp", locale)}
          </p>
        </CardContent>
      </Card>
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">{a("comparison", locale)}</CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {details.map(([key, value]) => (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <span className="text-muted-foreground">{a(key, locale)}</span>
                <span className="font-semibold tabular-nums">{value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{a("history", locale)}</CardTitle>
          </CardHeader>
          <CardContent>
            <HistoryList
              events={row.history}
              timezone={timezone}
              locale={locale}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
