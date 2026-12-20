"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { t, type Locale } from "@/lib/i18n";
import {
  activeBreak,
  elapsedSeconds,
  localDateTime,
  plannedSeconds,
  storeTimeCandidates,
  type AttendanceMutation,
  type AttendanceRow,
  type AttendanceValues,
} from "@/lib/attendance/model";
import {
  a,
  breakDuration,
  BreakList,
  errorText,
  HistoryList,
  timeRange,
  varianceDuration,
  workDuration,
} from "./attendance-shared";

type TimeFieldValue = {
  local: string;
  original: string | null;
  occurrence: number | null;
};

function timeField(value: string | null, timezone: string): TimeFieldValue {
  if (!value) return { local: "", original: null, occurrence: null };
  const local = localDateTime(value, timezone);
  const candidates = storeTimeCandidates(local, timezone);
  return {
    local,
    original: value,
    occurrence: candidates.findIndex(
      (candidate) =>
        Math.floor(Date.parse(candidate) / 1000) ===
        Math.floor(Date.parse(value) / 1000),
    ),
  };
}

function resolveTime(
  field: TimeFieldValue,
  timezone: string,
): string | null | undefined {
  if (!field.local) return null;
  if (field.original) return field.original;
  const candidates = storeTimeCandidates(field.local, timezone);
  if (candidates.length === 1) return candidates[0];
  return field.occurrence === null ? undefined : candidates[field.occurrence];
}

function TimeInput({
  name,
  value,
  onChange,
  timezone,
  locale,
}: {
  name: string;
  value: TimeFieldValue;
  onChange: (value: TimeFieldValue) => void;
  timezone: string;
  locale: Locale;
}) {
  const candidates = storeTimeCandidates(value.local, timezone);
  return (
    <div className="min-w-0 space-y-1.5">
      <label
        className="block text-sm font-medium"
        htmlFor={`attendance-${name}`}
      >
        {a(name, locale)}
      </label>
      <Input
        className="min-w-0"
        id={`attendance-${name}`}
        type="datetime-local"
        step="1"
        value={value.local}
        onChange={(event) =>
          onChange({
            local: event.target.value,
            original: null,
            occurrence: null,
          })
        }
      />
      {candidates.length > 1 ? (
        <div className="space-y-1 text-xs text-muted-foreground">
          <label htmlFor={`attendance-${name}-occurrence`}>
            {a("repeatedTime", locale)}
          </label>
          <select
            id={`attendance-${name}-occurrence`}
            className="w-full rounded-md border bg-background p-2"
            value={value.occurrence ?? ""}
            onChange={(event) =>
              onChange({
                ...value,
                original: null,
                occurrence:
                  event.target.value === "" ? null : Number(event.target.value),
              })
            }
          >
            <option value="">—</option>
            {candidates.map((instant, index) => (
              <option key={instant} value={index}>
                {a("occurrence", locale, {
                  n: index + 1,
                  offset:
                    new Intl.DateTimeFormat("en", {
                      timeZone: timezone,
                      timeZoneName: "shortOffset",
                    })
                      .formatToParts(new Date(instant))
                      .find((part) => part.type === "timeZoneName")?.value ??
                    "",
                })}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
}

export interface AttendanceAdjustmentProps {
  row: AttendanceRow;
  mode: "adjust" | "request";
  timezone: string;
  locale: Locale;
  now: number;
  onClose: () => void;
  onSubmit: (payload: Omit<AttendanceMutation, "operationId">) => Promise<void>;
}

export function AttendanceAdjustmentDialog({
  row: initialRow,
  mode,
  timezone,
  locale,
  now,
  onClose,
  onSubmit,
}: AttendanceAdjustmentProps) {
  const [row] = useState(initialRow);
  const [start, setStart] = useState(() =>
    timeField(row.clock_in_at, timezone),
  );
  const [end, setEnd] = useState(() => timeField(row.clock_out_at, timezone));
  const [breakEnd, setBreakEnd] = useState(() => timeField(null, timezone));
  const [overrideMinutes, setOverrideMinutes] = useState<string | null>(null);
  const [exactOverride, setExactOverride] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const open = activeBreak(row);
  const resolvedStart = resolveTime(start, timezone);
  const resolvedEnd = resolveTime(end, timezone);
  const resolvedBreakEnd = resolveTime(breakEnd, timezone);
  const automaticRest =
    row.break_seconds +
    (open && resolvedBreakEnd
      ? Math.max(0, elapsedSeconds(open.start_at, resolvedBreakEnd))
      : 0);
  const rest =
    exactOverride ??
    (overrideMinutes === null
      ? automaticRest
      : overrideMinutes.trim() === ""
        ? NaN
        : Math.round(Number(overrideMinutes) * 60));
  const actual =
    resolvedStart && resolvedEnd && Number.isFinite(rest)
      ? elapsedSeconds(resolvedStart, resolvedEnd) - rest
      : null;
  const plan = plannedSeconds(row);
  const pendingRequest = mode === "adjust" ? row.request : null;
  const originalStart =
    row.history.find((event) => event.kind === "clock_in")?.after_values
      .clock_in_at ?? null;
  const originalEnd =
    row.history.find((event) => event.kind === "clock_out")?.after_values
      .clock_out_at ?? null;
  const originalRest = row.breaks.reduce(
    (total, entry) =>
      total +
      (entry.original_end_at
        ? elapsedSeconds(entry.start_at, entry.original_end_at)
        : 0),
    0,
  );

  function useRequest(values: AttendanceValues) {
    setStart(timeField(values.clockInAt, timezone));
    setEnd(timeField(values.clockOutAt, timezone));
    setBreakEnd(timeField(open ? values.breakEndAt : null, timezone));
    setOverrideMinutes(null);
    setExactOverride(values.breakSeconds);
  }

  function usePlan() {
    if (!start.local) setStart(timeField(row.planned_start, timezone));
    if (!end.local && row.planned_end && Date.parse(row.planned_end) <= now)
      setEnd(timeField(row.planned_end, timezone));
    if (!row.clock_in_at) setExactOverride(row.planned_break_seconds);
  }

  async function submit(event?: FormEvent, reject = false) {
    event?.preventDefault();
    if (pending) return;
    setError(null);
    if (!reason.trim()) {
      setError(a("error.reason_required", locale));
      return;
    }
    if (!reject) {
      const futureLimit = now + 2000; // The database enforces the exact current server time.
      if (
        resolvedStart === undefined ||
        resolvedEnd === undefined ||
        (open && resolvedBreakEnd === undefined)
      ) {
        setError(a("error.local_time", locale));
        return;
      }
      if (
        !resolvedStart ||
        Date.parse(resolvedStart) > futureLimit ||
        (resolvedEnd &&
          (Date.parse(resolvedEnd) > futureLimit ||
            Date.parse(resolvedEnd) <= Date.parse(resolvedStart)))
      ) {
        setError(a("error.invalid_time", locale));
        return;
      }
      if (
        !Number.isInteger(rest) ||
        rest < 0 ||
        (actual !== null && actual < 0) ||
        (open &&
          (!resolvedBreakEnd ||
            Date.parse(resolvedBreakEnd) <= Date.parse(open.start_at) ||
            Date.parse(resolvedBreakEnd) > futureLimit ||
            (resolvedEnd &&
              Date.parse(resolvedBreakEnd) > Date.parse(resolvedEnd))))
      ) {
        setError(a("error.invalid_break", locale));
        return;
      }
    }
    setPending(true);
    try {
      await onSubmit({
        action: reject ? "reject" : mode,
        recordId: row.id,
        assignmentId: row.assignment_id,
        memberId: row.member_id,
        date: row.work_date,
        version: row.version,
        reason: reason.trim(),
        ...(pendingRequest ? { requestId: pendingRequest.id } : {}),
        ...(!reject
          ? {
              clockInAt: resolvedStart,
              clockOutAt: resolvedEnd ?? null,
              breakSeconds: rest,
              breakEndAt: open ? resolvedBreakEnd : null,
            }
          : {}),
      });
      onClose();
    } catch (issue) {
      setError(errorText(issue, locale));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen && !pending) onClose();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-lg">
        <DialogHeader>
          <DialogTitle>
            {a(mode === "adjust" ? "edit" : "requestCorrection", locale)} ·{" "}
            {row.member_name || a("unknownMember", locale)}
          </DialogTitle>
          <DialogDescription>
            {a(mode === "adjust" ? "editHelp" : "requestHelp", locale)}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 sm:grid-cols-2 text-sm">
          <div className="space-y-1 rounded-md border bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground">
              {a("schedule", locale)}
            </p>
            <p className="font-semibold tabular-nums">
              {timeRange(
                row.planned_start,
                row.planned_end,
                timezone,
                row.work_date,
              )}
            </p>
            <p>
              {a("plannedBreak", locale)}{" "}
              {breakDuration(row.planned_break_seconds, locale)}
            </p>
          </div>
          <div className="space-y-1 rounded-md border bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground">
              {a("current", locale)}
            </p>
            <p className="font-semibold tabular-nums">
              {timeRange(
                row.clock_in_at,
                row.clock_out_at,
                timezone,
                row.work_date,
              )}
            </p>
            <p>
              {a("actualBreak", locale)}{" "}
              {breakDuration(row.break_seconds, locale)}
            </p>
          </div>
          <div className="space-y-1 rounded-md border bg-muted/40 p-3 sm:col-span-2">
            <p className="text-xs text-muted-foreground">
              {a("original", locale)}
            </p>
            <p className="font-semibold tabular-nums">
              {timeRange(originalStart, originalEnd, timezone, row.work_date)} ·{" "}
              {breakDuration(originalRest, locale)}
            </p>
            <BreakList row={row} timezone={timezone} locale={locale} raw />
          </div>
        </div>
        {pendingRequest ? (
          <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            <p className="font-medium">{a("requestedValues", locale)}</p>
            <p>
              {timeRange(
                pendingRequest.proposed_values.clockInAt,
                pendingRequest.proposed_values.clockOutAt,
                timezone,
                row.work_date,
              )}{" "}
              ·{" "}
              {breakDuration(
                pendingRequest.proposed_values.breakSeconds,
                locale,
              )}
            </p>
            <p className="break-words">{pendingRequest.reason}</p>
          </div>
        ) : null}
        <form className="space-y-4" onSubmit={submit} noValidate>
          <p className="text-xs text-muted-foreground">
            {timezone} · {a("localTimeHelp", locale)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TimeInput
              name="actualIn"
              value={start}
              onChange={setStart}
              timezone={timezone}
              locale={locale}
            />
            <TimeInput
              name="actualOut"
              value={end}
              onChange={setEnd}
              timezone={timezone}
              locale={locale}
            />
          </div>
          {open ? (
            <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3">
              <p className="text-sm text-amber-900">
                {a("openBreakHelp", locale)}
              </p>
              <TimeInput
                name="actualBreakEnd"
                value={breakEnd}
                onChange={(value) => {
                  setBreakEnd(value);
                  setExactOverride(null);
                  setOverrideMinutes(null);
                }}
                timezone={timezone}
                locale={locale}
              />
            </div>
          ) : null}
          <div className="space-y-1.5">
            <label htmlFor="attendance-rest" className="text-sm font-medium">
              {a("unpaidBreak", locale)} ({a("minuteUnit", locale)})
            </label>
            <Input
              id="attendance-rest"
              type="number"
              min="0"
              step="0.01"
              value={
                overrideMinutes ?? (rest / 60).toFixed(2).replace(/\.?0+$/, "")
              }
              onChange={(event) => {
                setExactOverride(null);
                setOverrideMinutes(event.target.value);
              }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {row.planned_start ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={usePlan}
              >
                {a("usePlan", locale)}
              </Button>
            ) : null}
            {pendingRequest ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => useRequest(pendingRequest.proposed_values)}
              >
                {a("useRequest", locale)}
              </Button>
            ) : null}
          </div>
          <p
            className="rounded-md bg-blue-50 p-3 text-sm text-blue-900"
            aria-live="polite"
          >
            {actual === null || actual < 0
              ? a("incomplete", locale)
              : a("preview", locale, {
                  actual: workDuration(actual, locale),
                  gap: varianceDuration(
                    plan === null ? null : actual - plan,
                    locale,
                  ),
                })}
          </p>
          <div className="space-y-1.5">
            <label htmlFor="attendance-reason" className="text-sm font-medium">
              {a(mode === "adjust" ? "reason" : "requestReason", locale)}
            </label>
            <Textarea
              id="attendance-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={500}
              rows={3}
              required
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm font-medium text-red-700">
              {error}
            </p>
          ) : null}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pending}
            >
              {t("common.cancel", locale)}
            </Button>
            {pendingRequest ? (
              <Button
                type="button"
                variant="destructive"
                disabled={pending}
                onClick={() => submit(undefined, true)}
              >
                {a("reject", locale)}
              </Button>
            ) : null}
            <Button type="submit" disabled={pending}>
              {a(
                mode === "request"
                  ? "sendRequest"
                  : pendingRequest
                    ? "approve"
                    : "saveAdjustment",
                locale,
              )}
            </Button>
          </DialogFooter>
        </form>
        {row.history.length ? (
          <section>
            <h3 className="font-semibold">{a("history", locale)}</h3>
            <HistoryList
              events={row.history}
              timezone={timezone}
              locale={locale}
            />
          </section>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
