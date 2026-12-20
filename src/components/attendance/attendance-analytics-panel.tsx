"use client";

import { Fragment, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  actualSeconds,
  attendanceState,
  liveBreakSeconds,
  localDateTime,
  plannedSeconds,
  rowKey,
  type AttendanceAnalyticsStore,
} from "@/lib/attendance/model";
import {
  groupAttendanceByEmployee,
  summarizeAnalytics,
  type AttendanceEmployeeSummary,
} from "@/lib/attendance/analytics";
import { t, type Locale } from "@/lib/i18n";
import {
  a,
  breakDuration,
  errorText,
  timeRange,
  useAttendanceAnalytics,
  varianceDuration,
  workDuration,
} from "./attendance-shared";

type AnalyticsSummary = ReturnType<typeof summarizeAnalytics>;
const summaryLabels = [
  "plannedHours",
  "confirmedHours",
  "totalGap",
  "comparableGap",
  "review",
];

function aggregateVariance(seconds: number, locale: Locale) {
  if (Math.abs(seconds) < 3600) return varianceDuration(seconds, locale);
  const remainder = Math.abs(seconds) % 60;
  return `${seconds < 0 ? "−" : "+"}${workDuration(seconds, locale)}${remainder ? ` ${a("seconds", locale, { seconds: remainder })}` : ""}`;
}

function employeeStoreLabel(
  employee: AttendanceEmployeeSummary,
  stores: Map<string, AttendanceAnalyticsStore>,
  locale: Locale,
) {
  return employee.stores.length === 1
    ? (stores.get(employee.stores[0].storeId)?.name ??
        a("branchCount", locale, { count: 1 }))
    : a("branchCount", locale, { count: employee.stores.length });
}

function summaryValues(summary: AnalyticsSummary, locale: Locale) {
  return [
    workDuration(summary.planned, locale),
    workDuration(summary.confirmed, locale),
    aggregateVariance(summary.totalGap, locale),
    summary.comparableGap === null
      ? a("noComparable", locale)
      : aggregateVariance(summary.comparableGap, locale),
    String(summary.review),
  ];
}

function SummaryGrid({
  summary,
  locale,
}: {
  summary: AnalyticsSummary;
  locale: Locale;
}) {
  return (
    <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
      {summaryValues(summary, locale).map((value, index) => (
        <div key={summaryLabels[index]} className="min-w-0">
          <dt className="text-xs text-muted-foreground">
            {a(summaryLabels[index], locale)}
          </dt>
          <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function StoreBreakdown({
  employee,
  stores,
  now,
  locale,
}: {
  employee: AttendanceEmployeeSummary;
  stores: Map<string, AttendanceAnalyticsStore>;
  now: number;
  locale: Locale;
}) {
  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3 sm:p-4">
      <h3 className="text-sm font-semibold">{a("branchBreakdown", locale)}</h3>
      {employee.stores.map((branch) => {
        const store = stores.get(branch.storeId);
        if (!store) return null;
        return (
          <section
            key={branch.storeId}
            className="space-y-3 rounded-md border bg-card p-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <h4 className="font-semibold">{store.name}</h4>
              <span className="text-xs text-muted-foreground">
                {store.timezone} ·{" "}
                {a("recordCount", locale, { count: branch.rows.length })} ·{" "}
                {a("incompleteCount", locale, {
                  count: branch.summary.incomplete,
                })}
              </span>
            </div>
            <SummaryGrid summary={branch.summary} locale={locale} />
            <details className="border-t pt-2">
              <summary className="cursor-pointer text-sm font-medium">
                {a("dailyBreakdown", locale)}
              </summary>
              <div className="mt-2 divide-y">
                {branch.rows.map((row) => {
                  const actual = actualSeconds(row);
                  const planned = plannedSeconds(row);
                  return (
                    <div
                      key={rowKey(row)}
                      className="grid grid-cols-2 gap-3 py-3 text-sm sm:grid-cols-4"
                    >
                      <div>
                        <p className="font-medium tabular-nums">
                          {row.work_date}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {a(attendanceState(row, now), locale)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          {a("schedule", locale)}
                        </p>
                        <p className="tabular-nums">
                          {timeRange(
                            row.planned_start,
                            row.planned_end,
                            store.timezone,
                            row.work_date,
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {workDuration(planned, locale)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          {a("actual", locale)}
                        </p>
                        <p className="tabular-nums">
                          {timeRange(
                            row.clock_in_at,
                            row.clock_out_at,
                            store.timezone,
                            row.work_date,
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {actual === null
                            ? a("incomplete", locale)
                            : workDuration(actual, locale)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          {a("actualBreak", locale)}
                        </p>
                        <p className="tabular-nums">
                          {breakDuration(liveBreakSeconds(row, now), locale)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {a("gap", locale)}{" "}
                          {varianceDuration(
                            actual !== null && planned !== null
                              ? actual - planned
                              : null,
                            locale,
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </details>
          </section>
        );
      })}
    </div>
  );
}

function EmployeeButton({
  employee,
  expanded,
  onToggle,
  locale,
}: {
  employee: AttendanceEmployeeSummary;
  expanded: boolean;
  onToggle: () => void;
  locale: Locale;
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      className="flex w-full items-start gap-2 rounded-md py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <ChevronDown
        className={`mt-0.5 h-4 w-4 shrink-0 ${expanded ? "rotate-180" : ""}`}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span className="block break-words font-semibold">
          {employee.name || a("unknownMember", locale)}
        </span>
        {employee.summary.incomplete > 0 ? (
          <span className="block text-xs text-muted-foreground">
            {a("incompleteCount", locale, {
              count: employee.summary.incomplete,
            })}
          </span>
        ) : null}
        {!employee.accountLinked ? (
          <span className="block text-xs text-muted-foreground">
            {a("unlinkedEmployee", locale)}
          </span>
        ) : null}
      </span>
    </button>
  );
}

export function AttendanceAnalyticsPanel({
  timezone,
  locale,
}: {
  timezone: string;
  locale: Locale;
}) {
  const [today] = useState(() =>
    localDateTime(Date.now(), timezone).slice(0, 10),
  );
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [scope, setScope] = useState("");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const valid = Boolean(
    from &&
    to &&
    to >= from &&
    (Date.parse(to) - Date.parse(from)) / 86400000 <= 31,
  );
  const query = useAttendanceAnalytics(null, from, to, valid);
  const data = query.data;
  const now = data ? Date.parse(data.now) : Date.parse(today);
  const stores = new Map(
    (data?.stores ?? []).map((store) => [store.id, store]),
  );
  const selectedStore = stores.has(scope) ? scope : "";
  const rows = (data?.rows ?? []).filter(
    (row) => !selectedStore || row.store_id === selectedStore,
  );
  const totals = summarizeAnalytics(rows, now);
  const employees = groupAttendanceByEmployee(rows, now);
  const visible = employees.filter((employee) =>
    (employee.name ?? a("unknownMember", locale))
      .toLocaleLowerCase()
      .includes(search.toLocaleLowerCase()),
  );
  const toggle = (key: string) =>
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Card id="attendance-analysis" className="scroll-mt-4">
      <CardHeader className="gap-3">
        <div className="space-y-1">
          <CardTitle role="heading" aria-level={2}>
            {a("crossStoreAnalytics", locale)}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {a("analyticsHint", locale)}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 grow sm:grow-0">
            <label
              htmlFor="attendance-analytics-scope"
              className="text-xs text-muted-foreground"
            >
              {a("storeScope", locale)}
            </label>
            <select
              id="attendance-analytics-scope"
              value={selectedStore}
              onChange={(event) => setScope(event.target.value)}
              className="block min-h-10 w-full rounded-md border bg-background px-3 text-sm sm:min-w-48"
            >
              <option value="">
                {a("allManagedStores", locale)}
                {data ? ` (${data.stores.length})` : ""}
              </option>
              {data?.stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="attendance-from"
              className="text-xs text-muted-foreground"
            >
              {a("from", locale)}
            </label>
            <Input
              id="attendance-from"
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="attendance-to"
              className="text-xs text-muted-foreground"
            >
              {a("to", locale)}
            </label>
            <Input
              id="attendance-to"
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
          <Button
            variant="outline"
            disabled={!valid || query.isFetching}
            onClick={() => query.refetch()}
          >
            {a("refresh", locale)}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!valid ? (
          <p role="alert" className="text-sm text-red-700">
            {a("error.invalid_range", locale)}
          </p>
        ) : query.isPending ? (
          <p className="text-sm text-muted-foreground">
            {t("common.loading", locale)}
          </p>
        ) : query.isError ? (
          <p role="alert" className="text-sm text-red-700">
            {errorText(query.error, locale)}
          </p>
        ) : data ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">
                {selectedStore
                  ? stores.get(selectedStore)?.name
                  : a("allManagedStores", locale)}
              </span>
              <span className="text-muted-foreground">
                {a("branchCount", locale, {
                  count: selectedStore ? 1 : data.stores.length,
                })}{" "}
                · {a("employeeCount", locale, { count: employees.length })}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {summaryValues(totals, locale)
                .slice(0, 4)
                .map((value, index) => (
                  <div
                    key={summaryLabels[index]}
                    className="min-w-0 rounded-md border bg-muted/20 p-3"
                  >
                    <p className="text-sm text-muted-foreground">
                      {a(summaryLabels[index], locale)}
                    </p>
                    <p
                      className={`mt-1 text-lg font-bold tabular-nums sm:text-xl ${index === 1 ? "text-emerald-700" : index === 2 && totals.totalGap < 0 ? "text-red-700" : ""}`}
                    >
                      {value}
                    </p>
                  </div>
                ))}
            </div>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>{a("totalGapHint", locale, { count: totals.incomplete })}</p>
              <p>{a("comparableGapHint", locale)}</p>
              <p>
                {a("identityHint", locale)} {a("localWorkDateHint", locale)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">
                {a("employeeCount", locale, { count: visible.length })}
              </p>
              <div className="relative w-full sm:w-56">
                <Search
                  className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  className="pl-9"
                  aria-label={a("search", locale)}
                  placeholder={a("search", locale)}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>
            {visible.length > 0 ? (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead>
                      <tr className="border-b text-xs text-muted-foreground">
                        {["person", "branch", ...summaryLabels].map((key) => (
                          <th key={key} className="px-2 py-3 font-medium">
                            {a(key, locale)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {visible.map((employee) => (
                        <Fragment key={employee.identityKey}>
                          <tr>
                            <td className="min-w-[125px] px-2 py-2">
                              <EmployeeButton
                                employee={employee}
                                expanded={expanded.has(employee.identityKey)}
                                onToggle={() => toggle(employee.identityKey)}
                                locale={locale}
                              />
                            </td>
                            <td className="px-2 py-3 text-xs text-muted-foreground">
                              {employeeStoreLabel(employee, stores, locale)}
                            </td>
                            {summaryValues(employee.summary, locale).map(
                              (value, index) => (
                                <td
                                  key={summaryLabels[index]}
                                  className="px-2 py-3 tabular-nums"
                                >
                                  {value}
                                </td>
                              ),
                            )}
                          </tr>
                          {expanded.has(employee.identityKey) ? (
                            <tr>
                              <td colSpan={7} className="px-2 py-3">
                                <StoreBreakdown
                                  employee={employee}
                                  stores={stores}
                                  now={now}
                                  locale={locale}
                                />
                              </td>
                            </tr>
                          ) : null}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-3 md:hidden">
                  {visible.map((employee) => (
                    <article
                      key={employee.identityKey}
                      className="space-y-3 rounded-lg border p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <EmployeeButton
                          employee={employee}
                          expanded={expanded.has(employee.identityKey)}
                          onToggle={() => toggle(employee.identityKey)}
                          locale={locale}
                        />
                        <span className="max-w-[45%] shrink-0 break-words text-right text-xs text-muted-foreground">
                          {employeeStoreLabel(employee, stores, locale)}
                        </span>
                      </div>
                      <SummaryGrid summary={employee.summary} locale={locale} />
                      {expanded.has(employee.identityKey) ? (
                        <StoreBreakdown
                          employee={employee}
                          stores={stores}
                          now={now}
                          locale={locale}
                        />
                      ) : null}
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <p className="p-4 text-center text-sm text-muted-foreground">
                {a("empty", locale)}
              </p>
            )}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
