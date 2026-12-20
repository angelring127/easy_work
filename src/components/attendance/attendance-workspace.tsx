"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, CalendarDays, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { t, type Locale } from "@/lib/i18n";
import type { AttendanceMutation, AttendanceRow } from "@/lib/attendance/model";
import {
  a,
  AttendanceError,
  errorText,
  useAttendance,
} from "./attendance-shared";
import { AttendanceAdjustmentDialog } from "./attendance-adjustment-dialog";
import { EmployeeAttendance } from "./employee-attendance";
import { ManagerAttendance } from "./manager-attendance";

export function AttendanceWorkspace({
  storeId,
  locale,
  timezone,
  initialMode,
  initialAssignment,
  initialDate,
}: {
  storeId: string;
  locale: Locale;
  timezone: string;
  initialMode?: "mine";
  initialAssignment?: string;
  initialDate?: string;
}) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState<string | undefined>(initialDate);
  const [mode, setMode] = useState<"manager" | "mine" | undefined>(initialMode);
  const [dialog, setDialog] = useState<{
    row: AttendanceRow;
    mode: "adjust" | "request";
  } | null>(null);
  const [initialDismissed, setInitialDismissed] = useState(false);
  const [clock, setClock] = useState(Date.now);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    error: boolean;
  } | null>(null);
  const query = useAttendance(storeId, date);
  const overview = query.data;

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Use the most recent server time as the reference for live break duration.
  const now = overview
    ? Date.parse(overview.now) + Math.max(0, clock - query.dataUpdatedAt)
    : clock;
  const showManager = Boolean(overview?.is_manager && mode !== "mine");
  const linkedRow =
    !initialDismissed && initialAssignment && showManager
      ? overview?.rows.find((row) => row.assignment_id === initialAssignment)
      : null;
  const activeDialog =
    dialog ?? (linkedRow ? { row: linkedRow, mode: "adjust" as const } : null);

  async function save(payload: Omit<AttendanceMutation, "operationId">) {
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          storeId,
          operationId: crypto.randomUUID(),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new AttendanceError(result.error);
      await queryClient.invalidateQueries({
        queryKey: ["attendance"],
      });
      setMessage({ text: a("saved", locale), error: false });
    } catch (error) {
      await queryClient.invalidateQueries({
        queryKey: ["attendance"],
      });
      throw error;
    } finally {
      setPending(false);
    }
  }

  async function punch(payload: Omit<AttendanceMutation, "operationId">) {
    if (pending) return;
    try {
      await save(payload);
    } catch (error) {
      setMessage({ text: errorText(error, locale), error: true });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <label htmlFor="attendance-date" className="text-sm font-medium">
            {a("date", locale)}
          </label>
          <Input
            className="w-auto"
            id="attendance-date"
            type="date"
            value={date ?? overview?.today ?? ""}
            onChange={(event) => {
              if (event.target.value) {
                setInitialDismissed(true);
                setDate(event.target.value);
                setMessage(null);
              }
            }}
            disabled={pending || Boolean(activeDialog)}
          />
          <Button
            variant="outline"
            onClick={() => {
              setInitialDismissed(true);
              setDate(undefined);
              setMessage(null);
            }}
            disabled={pending}
          >
            {a("today", locale)}
          </Button>
          <span className="text-xs text-muted-foreground">
            {overview?.timezone ?? timezone}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {overview?.is_manager && overview.member_id ? (
            <div className="flex rounded-md bg-muted p-1">
              <Button
                type="button"
                size="sm"
                variant={showManager ? "secondary" : "ghost"}
                aria-pressed={showManager}
                onClick={() => setMode("manager")}
              >
                {a("manager", locale)}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={!showManager ? "secondary" : "ghost"}
                aria-pressed={!showManager}
                onClick={() => setMode("mine")}
              >
                {a("mine", locale)}
              </Button>
            </div>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            aria-label={a("refresh", locale)}
            onClick={() => query.refetch()}
            disabled={query.isFetching}
          >
            <RefreshCw
              className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </div>
      {message ? (
        <p
          role={message.error ? "alert" : "status"}
          className={`rounded-md border p-3 text-sm ${message.error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}
        >
          {message.text}
        </p>
      ) : null}
      {query.isPending ? (
        <div className="flex items-center justify-center gap-2 p-12 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t("common.loading", locale)}
        </div>
      ) : null}
      {query.isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p>{errorText(query.error, locale)}</p>
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>
            {a("refresh", locale)}
          </Button>
        </div>
      ) : null}
      {overview && !query.isError && showManager ? (
        <div className="flex justify-end">
          <Button asChild variant="outline">
            <Link href={`/${locale}/dashboard/analytics#attendance-analysis`}>
              <BarChart3 className="mr-2 h-4 w-4" />
              {a("crossStoreAnalytics", locale)}
            </Link>
          </Button>
        </div>
      ) : null}
      {overview && !query.isError ? (
        showManager ? (
          <ManagerAttendance
            overview={overview}
            storeId={storeId}
            locale={locale}
            now={now}
            onEdit={(row) => setDialog({ row, mode: "adjust" })}
          />
        ) : (
          <EmployeeAttendance
            key={`${storeId}:${overview.date}:${initialAssignment ?? ""}`}
            overview={overview}
            storeId={storeId}
            locale={locale}
            now={now}
            pending={pending}
            onPunch={punch}
            onRequest={(row) => setDialog({ row, mode: "request" })}
            initialAssignment={initialAssignment}
          />
        )
      ) : null}
      {activeDialog && overview ? (
        <AttendanceAdjustmentDialog
          row={activeDialog.row}
          mode={activeDialog.mode}
          timezone={overview.timezone}
          locale={locale}
          now={now}
          onClose={() => {
            setInitialDismissed(true);
            setDialog(null);
          }}
          onSubmit={save}
        />
      ) : null}
    </div>
  );
}
