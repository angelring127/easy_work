"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Search } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import {
  activeBreak,
  actualSeconds,
  attendanceState,
  elapsedSeconds,
  liveBreakSeconds,
  needsReview,
  plannedSeconds,
  recordedBreakSeconds,
  rowKey,
  storeTimeCandidates,
  summarizeAttendance,
  type AttendanceOverview,
  type AttendanceRow,
} from "@/lib/attendance/model";
import {
  a,
  AttendanceStatus,
  breakDuration,
  emptyRow,
  HistoryList,
  punchVariance,
  timeRange,
  varianceDuration,
  workDuration,
} from "./attendance-shared";

const filters = [
  "all",
  "review",
  "active",
  "onBreak",
  "complete",
  "upcoming",
] as const;
type Filter = (typeof filters)[number];

function matches(row: AttendanceRow, filter: Filter, now: number): boolean {
  switch (filter) {
    case "review":
      return needsReview(row, now);
    case "active":
      return Boolean(row.clock_in_at && !row.clock_out_at);
    case "onBreak":
      return Boolean(activeBreak(row));
    case "complete":
      return actualSeconds(row) !== null;
    case "upcoming":
      return attendanceState(row, now) === "upcoming";
    default:
      return true;
  }
}

function Timeline({
  row,
  now,
  timezone,
  locale,
}: {
  row: AttendanceRow;
  now: number;
  timezone: string;
  locale: Locale;
}) {
  const day = storeTimeCandidates(`${row.work_date}T00:00`, timezone)[0];
  if (!day) return <span>—</span>;
  const origin = Date.parse(day);
  const latest = Math.max(
    row.planned_end ? Date.parse(row.planned_end) : origin,
    row.clock_out_at
      ? Date.parse(row.clock_out_at)
      : row.clock_in_at
        ? now
        : origin,
  );
  const span = Math.max(86400000, Math.min(172800000, latest - origin));
  const position = (start: string, end: string | number) => {
    const left = Math.max(
      0,
      Math.min(100, ((Date.parse(start) - origin) / span) * 100),
    );
    const right = Math.max(
      left,
      Math.min(
        100,
        (((typeof end === "string" ? Date.parse(end) : end) - origin) / span) *
          100,
      ),
    );
    return { left: `${left}%`, width: `${right - left}%` };
  };
  return (
    <div
      className="relative h-9 overflow-hidden rounded-sm border-x bg-[linear-gradient(to_right,transparent_24.5%,#e2e8f0_25%,transparent_25.5%,transparent_49.5%,#e2e8f0_50%,transparent_50.5%,transparent_74.5%,#e2e8f0_75%,transparent_75.5%)]"
      role="img"
      aria-label={`${a("planned", locale)} ${timeRange(row.planned_start, row.planned_end, timezone)} · ${a("actualLabel", locale)} ${timeRange(row.clock_in_at, row.clock_out_at, timezone)}`}
    >
      {row.planned_start && row.planned_end ? (
        <span
          className="absolute top-2 h-2 rounded bg-slate-400"
          style={position(row.planned_start, row.planned_end)}
        />
      ) : null}
      {row.clock_in_at ? (
        <span
          className={`absolute top-5 h-2 rounded ${row.clock_out_at ? "bg-blue-600" : "bg-[repeating-linear-gradient(135deg,#d97706_0px,#d97706_3px,#fde68a_3px,#fde68a_6px)]"}`}
          style={position(row.clock_in_at, row.clock_out_at ?? now)}
        />
      ) : null}
      {row.breaks.map((entry) => (
        <span
          key={entry.id}
          className="absolute top-5 h-2 border-x border-white bg-amber-200"
          style={position(entry.start_at, entry.end_at ?? now)}
        />
      ))}
    </div>
  );
}

function recordDetails({
  row,
  overview,
  now,
  locale,
}: {
  row: AttendanceRow;
  overview: AttendanceOverview;
  now: number;
  locale: Locale;
}) {
  const plan = plannedSeconds(row);
  const actual = actualSeconds(row);
  const rest = liveBreakSeconds(row, now);
  const open = activeBreak(row);
  const gap = plan === null || actual === null ? null : actual - plan;
  const { timezone } = overview;
  return {
    schedule: (
      <div className="space-y-1">
        <p className="font-medium tabular-nums">
          {timeRange(
            row.planned_start,
            row.planned_end,
            timezone,
            row.work_date,
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {workDuration(plan, locale)}
        </p>
      </div>
    ),
    actual: (
      <div className="space-y-1">
        <p className="font-medium tabular-nums">
          {timeRange(
            row.clock_in_at,
            row.clock_out_at,
            timezone,
            row.work_date,
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {actual === null
            ? a("incomplete", locale)
            : workDuration(actual, locale)}
        </p>
      </div>
    ),
    breaks: (
      <div className="space-y-1">
        <p
          className={`font-semibold tabular-nums ${open ? "text-amber-800" : ""}`}
        >
          {a("actualLabel", locale)} {breakDuration(rest, locale)}
        </p>
        <p className="text-xs text-muted-foreground">
          {a("planned", locale)}{" "}
          {plan === null
            ? "—"
            : breakDuration(row.planned_break_seconds, locale)}
          {plan !== null && rest !== null
            ? ` · ${varianceDuration(rest - row.planned_break_seconds, locale)}`
            : ""}
        </p>
        {open ? (
          <p className="text-xs text-amber-800">
            {a("breakProgress", locale, {
              value: breakDuration(
                Math.max(0, elapsedSeconds(open.start_at, now)),
                locale,
              ),
            })}
          </p>
        ) : null}
        {row.adjusted && row.break_seconds !== recordedBreakSeconds(row) ? (
          <p className="text-xs text-muted-foreground">
            {a("restAdjustedShort", locale)}
          </p>
        ) : null}
      </div>
    ),
    gap: (
      <div className="space-y-1">
        <p
          className={`font-semibold tabular-nums ${gap === null ? "" : gap < 0 ? "text-red-700" : gap > 0 ? "text-blue-700" : "text-emerald-700"}`}
        >
          {varianceDuration(gap, locale)}
        </p>
        {row.planned_start && row.clock_in_at ? (
          <p className="text-xs text-muted-foreground">
            {a("actualIn", locale)}{" "}
            {punchVariance(row.planned_start, row.clock_in_at, locale)}
          </p>
        ) : null}
        {row.planned_end && row.clock_out_at ? (
          <p className="text-xs text-muted-foreground">
            {a("actualOut", locale)}{" "}
            {punchVariance(row.planned_end, row.clock_out_at, locale)}
          </p>
        ) : null}
      </div>
    ),
  };
}

interface ManagerAttendanceProps {
  overview: AttendanceOverview;
  storeId: string;
  locale: Locale;
  now: number;
  onEdit: (row: AttendanceRow) => void;
}

export function ManagerAttendance({
  overview,
  storeId,
  locale,
  now,
  onEdit,
}: ManagerAttendanceProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [memberId, setMemberId] = useState("");
  const rows = overview.rows;
  const dailyRows = rows.filter((row) => row.work_date === overview.date);
  const summary = summarizeAttendance(dailyRows, now);
  const liveSummary = summarizeAttendance(rows, now);
  const visible = rows.filter(
    (row) =>
      matches(row, filter, now) &&
      (row.member_name ?? a("unknownMember", locale))
        .toLocaleLowerCase()
        .includes(search.toLocaleLowerCase()),
  );
  const metrics = [
    [
      "plannedHours",
      workDuration(summary.planned, locale),
      a("recordCount", locale, { count: dailyRows.length }),
    ],
    [
      "confirmedHours",
      workDuration(summary.confirmed, locale),
      a("comparableHours", locale, {
        value: workDuration(summary.comparable, locale),
      }),
    ],
    ["review", String(liveSummary.review), a("tableHint", locale)],
    [
      "active",
      String(liveSummary.active),
      a("activeBreakCount", locale, { count: liveSummary.breaking }),
    ],
  ];
  const history = rows
    .flatMap((row) =>
      row.history.map((entry) => ({ ...entry, memberName: row.member_name })),
    )
    .sort(
      (left, right) =>
        Date.parse(right.recorded_at) - Date.parse(left.recorded_at),
    )
    .slice(0, 12);
  const member = overview.members.find((entry) => entry.id === memberId);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(([key, value, help]) => (
          <Card key={key}>
            <CardContent className="space-y-1 p-4">
              <p className="text-sm font-medium text-muted-foreground">
                {a(key, locale)}
              </p>
              <p
                className={`text-xl font-bold tabular-nums sm:text-2xl ${key === "confirmedHours" ? "text-emerald-700" : key === "review" ? "text-red-700" : ""}`}
              >
                {value}
              </p>
              <p className="text-xs text-muted-foreground">{help}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader className="gap-3 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="text-xl">{a("records", locale)}</CardTitle>
              <p className="text-xs text-muted-foreground">
                {a("tableHint", locale)} · {a("autoRefresh", locale)}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdding((value) => !value)}
              disabled={overview.date > overview.today}
            >
              <Plus className="mr-2 h-4 w-4" />
              {a("add", locale)}
            </Button>
          </div>
          {adding ? (
            <div className="flex flex-wrap gap-2 rounded-md border bg-muted/30 p-3">
              <label className="sr-only" htmlFor="attendance-member">
                {a("person", locale)}
              </label>
              <select
                className="min-h-10 flex-1 rounded-md border bg-background px-3 text-sm"
                id="attendance-member"
                value={memberId}
                onChange={(event) => setMemberId(event.target.value)}
              >
                <option value="">{a("chooseMember", locale)}</option>
                {overview.members.map((entry) => (
                  <option value={entry.id} key={entry.id}>
                    {entry.name || a("unknownMember", locale)}
                    {entry.is_guest ? ` · ${a("guest", locale)}` : ""}
                  </option>
                ))}
              </select>
              <Button
                disabled={!member}
                onClick={() => {
                  onEdit(
                    emptyRow(storeId, member.id, member.name, overview.date),
                  );
                  setAdding(false);
                }}
              >
                {a("edit", locale)}
              </Button>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1">
              {filters.map((key) => (
                <Button
                  key={key}
                  size="sm"
                  variant={filter === key ? "secondary" : "ghost"}
                  className="min-h-10"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                >
                  {a(key, locale)}{" "}
                  {rows.filter((entry) => matches(entry, key, now)).length}
                </Button>
              ))}
            </div>
            <div className="relative w-full sm:w-52">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={a("search", locale)}
                aria-label={a("search", locale)}
              />
            </div>
          </div>
        </CardHeader>
        <div className="hidden overflow-x-auto border-t xl:block">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                {[
                  "person",
                  "schedule",
                  "actual",
                  "unpaidBreak",
                  "gap",
                  "timeline",
                  "status",
                  "action",
                ].map((name, index) => (
                  <th
                    key={name}
                    className="px-3 py-3 font-medium"
                    style={{
                      width: `${[12, 13, 13, 14, 13, 15, 12, 8][index]}%`,
                    }}
                  >
                    {a(name, locale)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {visible.map((row) => {
                const details = recordDetails({ row, overview, now, locale });
                return (
                  <tr key={rowKey(row)} className="align-middle">
                    <td className="space-y-1 px-3 py-4">
                      <p className="break-words font-semibold">
                        {row.member_name || a("unknownMember", locale)}
                      </p>
                      {row.work_date !== overview.date ? (
                        <p className="text-xs text-muted-foreground">
                          {row.work_date}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3 py-4">{details.schedule}</td>
                    <td className="px-3 py-4">{details.actual}</td>
                    <td className="px-3 py-4">{details.breaks}</td>
                    <td className="px-3 py-4">{details.gap}</td>
                    <td className="px-3 py-4">
                      <Timeline
                        row={row}
                        now={now}
                        timezone={overview.timezone}
                        locale={locale}
                      />
                    </td>
                    <td className="px-3 py-4">
                      <AttendanceStatus row={row} now={now} locale={locale} />
                    </td>
                    <td className="px-2 py-4">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-auto min-h-9 whitespace-normal px-2 text-xs"
                        aria-label={`${row.member_name ?? ""} ${a("edit", locale)}`}
                        onClick={() => onEdit(row)}
                      >
                        {a("edit", locale)}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="divide-y border-t xl:hidden">
          {visible.map((row) => {
            const details = recordDetails({ row, overview, now, locale });
            return (
              <article key={rowKey(row)} className="space-y-3 p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">
                      {row.member_name || a("unknownMember", locale)}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {row.work_date}
                    </p>
                  </div>
                  <AttendanceStatus row={row} now={now} locale={locale} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["schedule", details.schedule],
                    ["actual", details.actual],
                    ["unpaidBreak", details.breaks],
                    ["gap", details.gap],
                  ].map(([name, content]) => (
                    <div key={String(name)} className="min-w-0">
                      <p className="mb-1 text-xs text-muted-foreground">
                        {a(String(name), locale)}
                      </p>
                      {content}
                    </div>
                  ))}
                </div>
                <Timeline
                  row={row}
                  now={now}
                  timezone={overview.timezone}
                  locale={locale}
                />
                <Button
                  variant="outline"
                  className="min-h-11 w-full"
                  aria-label={`${row.member_name ?? ""} ${a("edit", locale)}`}
                  onClick={() => onEdit(row)}
                >
                  {a("edit", locale)}
                </Button>
              </article>
            );
          })}
        </div>
        {!visible.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {a("empty", locale)}
          </p>
        ) : null}
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">{a("history", locale)}</CardTitle>
        </CardHeader>
        <CardContent>
          <HistoryList
            events={history}
            timezone={overview.timezone}
            locale={locale}
            withName
          />
        </CardContent>
      </Card>
    </div>
  );
}
