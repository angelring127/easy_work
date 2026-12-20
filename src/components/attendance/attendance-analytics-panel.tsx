"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  localDateTime,
  summarizeAttendance,
  type AttendanceRow,
} from "@/lib/attendance/model";
import { t, type Locale } from "@/lib/i18n";
import {
  a,
  errorText,
  useAttendance,
  varianceDuration,
  workDuration,
} from "./attendance-shared";

export function AttendanceAnalyticsPanel({
  storeId,
  timezone,
  locale,
}: {
  storeId: string;
  timezone: string;
  locale: Locale;
}) {
  const [today] = useState(() =>
    localDateTime(Date.now(), timezone).slice(0, 10),
  );
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const valid = Boolean(
    from &&
    to &&
    to >= from &&
    (Date.parse(to) - Date.parse(from)) / 86400000 <= 31,
  );
  const query = useAttendance(storeId, from, to, valid);
  const data = query.data;
  const now = data ? Date.parse(data.now) : Date.parse(today);
  const rows = data?.rows ?? [];
  const totals = summarizeAttendance(rows, now);
  const byMember = new Map<string, AttendanceRow[]>();
  for (const row of rows)
    byMember.set(row.member_id, [...(byMember.get(row.member_id) ?? []), row]);
  const summaries = Array.from(byMember.values(), (entries) => ({
    name: entries[0].member_name,
    id: entries[0].member_id,
    summary: summarizeAttendance(entries, now),
  })).sort((left, right) => right.summary.confirmed - left.summary.confirmed);

  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle>{a("analytics", locale)}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {a("analyticsHint", locale)} · {a("openHours", locale)}
        </p>
        <div className="flex flex-wrap items-end gap-2">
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
        ) : !data?.is_manager ? (
          <p className="text-sm text-muted-foreground">
            {a("error.forbidden", locale)}
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ["plannedHours", workDuration(totals.planned, locale)],
                ["confirmedHours", workDuration(totals.confirmed, locale)],
                [
                  "comparableGap",
                  varianceDuration(
                    totals.comparableActual - totals.comparable,
                    locale,
                  ),
                ],
              ].map(([key, value]) => (
                <div key={key} className="rounded-md border bg-muted/20 p-3">
                  <p className="text-sm text-muted-foreground">
                    {a(key, locale)}
                  </p>
                  <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {a("comparableHours", locale, {
                value: workDuration(totals.comparable, locale),
              })}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    {[
                      "person",
                      "plannedHours",
                      "confirmedHours",
                      "comparableGap",
                      "review",
                    ].map((key) => (
                      <th key={key} className="px-2 py-3 font-medium">
                        {a(key, locale)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {summaries.map(({ id, name, summary }) => (
                    <tr key={id}>
                      <td className="px-2 py-3 font-medium">
                        {name || a("unknownMember", locale)}
                      </td>
                      <td className="px-2 py-3 tabular-nums">
                        {workDuration(summary.planned, locale)}
                      </td>
                      <td className="px-2 py-3 tabular-nums">
                        {workDuration(summary.confirmed, locale)}
                      </td>
                      <td className="px-2 py-3 tabular-nums">
                        {varianceDuration(
                          summary.comparableActual - summary.comparable,
                          locale,
                        )}
                      </td>
                      <td className="px-2 py-3 tabular-nums">
                        {summary.review}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {summaries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {a("empty", locale)}
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
