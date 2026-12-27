"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { t, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { workDuration } from "@/components/attendance/attendance-shared";
import {
  employeeScheduleDate, employeeShiftTime, employeeWeek,
  type EmployeeSchedule, type EmployeeScheduleChange,
} from "@/lib/schedule/employee-schedule";

function useEmployeeSchedule(week: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["employee-schedule", user?.id, week],
    enabled: Boolean(user),
    queryFn: async ({ signal }): Promise<EmployeeSchedule> => {
      const response = await fetch(`/api/schedule/mine?date=${week}`, { signal, cache: "no-store" });
      if (!response.ok) throw new Error("mySchedule.error.unavailable");
      return (await response.json()).data;
    },
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

function ChangeAlert({ change, locale }: {
  change: EmployeeScheduleChange;
  locale: Locale;
}) {
  const followingShift = useRef(false);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const read = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/schedule/mine", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: change.id }),
      });
      if (!response.ok) throw new Error("mySchedule.error.unavailable");
    },
    onSuccess: () => {
      const readAt = new Date().toISOString();
      queryClient.setQueriesData<EmployeeSchedule>({ queryKey: ["employee-schedule", user?.id] }, (data) =>
        data && { ...data, changes: data.changes.map((notice) => notice.id === change.id ? { ...notice, read_at: readAt } : notice) });
    },
  });
  const date = employeeScheduleDate(change.work_date, locale, { month: "long", day: "numeric", weekday: "short" });
  const before = employeeShiftTime(change.previous_start, change.previous_end);
  const after = employeeShiftTime(change.new_start, change.new_end);
  const target = `/${locale}/my-schedule?date=${change.work_date}&shift=${change.assignment_id}`;
  return (
    <Dialog onOpenChange={(open) => { if (open && !change.read_at && !read.isPending) read.mutate(); }}>
      <DialogTrigger asChild>
        <button type="button" className="flex w-full items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3 text-left text-blue-950 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-blue-700">
          <Bell className="size-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
              {t("mySchedule.change", locale)}
              {!change.read_at && <span className="rounded-sm bg-blue-100 px-1.5 text-xs text-blue-900">{t("mySchedule.unread", locale)}</span>}
            </span>
            <span className="block break-words text-xs">{change.store_name} · {date} · {after}</span>
          </span>
          <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent
        className="w-[calc(100%_-_2rem)] max-w-md rounded-xl"
        onCloseAutoFocus={(event) => {
          if (followingShift.current) event.preventDefault();
          followingShift.current = false;
        }}
      >
        <DialogHeader>
          <DialogTitle>{t("mySchedule.change", locale)}</DialogTitle>
          <DialogDescription className="break-words">{change.store_name} · {date}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-2 tabular-nums">
          <div className="min-w-0 rounded-lg bg-muted p-3">
            <dt className="text-xs text-muted-foreground">{t("mySchedule.before", locale)}</dt>
            <dd className="mt-1 break-words text-sm font-bold sm:text-lg">{before}</dd>
          </div>
          <div className="min-w-0 rounded-lg bg-blue-50 p-3 text-blue-900">
            <dt className="text-xs">{t("mySchedule.after", locale)}</dt>
            <dd className="mt-1 break-words text-sm font-bold sm:text-lg">{after}</dd>
          </div>
        </dl>
        {read.isError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-red-800">
            {t("mySchedule.readError", locale)}
            <Button type="button" variant="outline" size="sm" onClick={() => read.mutate()}>{t("mySchedule.retry", locale)}</Button>
          </div>
        )}
        {change.can_open && (
          <DialogClose asChild>
            <Button asChild>
              <Link href={target} onClick={() => { followingShift.current = true; }}>
                {t("mySchedule.viewUpdated", locale)}
              </Link>
            </Button>
          </DialogClose>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ChangeAlerts({ changes, locale }: {
  changes: EmployeeScheduleChange[];
  locale: Locale;
}) {
  if (!changes.length) return null;
  return (
    <section aria-label={t("mySchedule.change", locale)} className="max-h-56 space-y-2 overflow-auto rounded-xl">
      {changes.map((change) => <ChangeAlert key={change.id} change={change} locale={locale} />)}
    </section>
  );
}

export function EmployeeScheduleHome({ locale }: { locale: Locale }) {
  const query = useEmployeeSchedule(employeeWeek());
  const next = query.data?.next_shift;
  return (
    <section aria-label={t("mySchedule.title", locale)} className="mb-6 space-y-3">
      <Card className="border-blue-900 bg-gradient-to-br from-slate-900 to-blue-800 text-white">
        <CardContent className="space-y-2 p-4 sm:p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4" aria-hidden="true" />{t("mySchedule.nextShift", locale)}</h3>
          {next ? (
            <>
              <p className="text-xs text-blue-100">{employeeScheduleDate(next.date, locale, { month: "long", day: "numeric", weekday: "long" })}</p>
              <p className="text-3xl font-bold tabular-nums sm:text-4xl">{employeeShiftTime(next.start_time, next.end_time)}</p>
              <p className="break-words text-sm">{next.store_name} · {next.work_item_name}</p>
            </>
          ) : (
            <p className="text-sm text-blue-100">
              {t(query.isError ? "mySchedule.error.unavailable" : query.isPending ? "common.loading" : "mySchedule.noUpcoming", locale)}
            </p>
          )}
          <Button asChild variant="secondary" size="sm">
            <Link href={`/${locale}/my-schedule${next ? `?date=${next.date}&shift=${next.id}` : ""}`}>
              {t(next ? "mySchedule.viewShift" : "mySchedule.title", locale)}
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>
      <ChangeAlerts changes={query.data?.changes ?? []} locale={locale} />
    </section>
  );
}

export function EmployeeScheduleWeek({ locale, week, selectedShift, onWeekChange }: {
  locale: Locale;
  week: string;
  selectedShift: string | null;
  onWeekChange: (date: string) => void;
}) {
  const query = useEmployeeSchedule(week);
  const selectedRow = useRef<HTMLLIElement>(null);
  const hasSelectedShift = query.data?.shifts.some(({ id }) => id === selectedShift);
  useEffect(() => {
    if (hasSelectedShift) selectedRow.current?.focus();
  }, [hasSelectedShift, selectedShift]);
  const data = query.data;
  const thisWeek = week === employeeWeek();
  const dateOptions = { month: "short", day: "numeric" } as const;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2 rounded-xl border bg-card p-2">
        <Button type="button" variant="ghost" size="icon" aria-label={t("mySchedule.previousWeek", locale)} onClick={() => onWeekChange(employeeWeek(week, -1))}><ChevronLeft aria-hidden="true" /></Button>
        <p className="text-center text-sm font-semibold">
          {employeeScheduleDate(week, locale, dateOptions)}
          {data ? ` – ${employeeScheduleDate(data.week_end, locale, dateOptions)}` : ""}
        </p>
        <Button type="button" variant="ghost" size="icon" aria-label={t("mySchedule.nextWeek", locale)} onClick={() => onWeekChange(employeeWeek(week, 1))}><ChevronRight aria-hidden="true" /></Button>
      </div>
      {query.isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
          {t("mySchedule.error.unavailable", locale)}
          <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()}>{t("mySchedule.retry", locale)}</Button>
        </div>
      )}
      {query.isPending && <p role="status" className="text-sm text-muted-foreground">{t("common.loading", locale)}</p>}
      {data && (
        <>
          <section aria-labelledby="weekly-totals" className="space-y-2">
            <h2 id="weekly-totals" className="font-semibold">{t("mySchedule.weeklyHours", locale)}</h2>
            <dl className="grid grid-cols-2 gap-2">
              <div className="min-w-0 rounded-xl border border-blue-100 bg-blue-50 p-3 text-blue-950">
                <dt className="text-xs font-semibold">{t(thisWeek ? "mySchedule.plannedCurrent" : "mySchedule.planned", locale)}</dt>
                <dd className="mt-1 text-lg font-bold tabular-nums">{workDuration(data.planned_seconds, locale)}</dd>
              </div>
              <div className="min-w-0 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-emerald-950">
                <dt className="text-xs font-semibold">{t(thisWeek ? "mySchedule.actualCurrent" : "mySchedule.actual", locale)}</dt>
                <dd className="mt-1 text-lg font-bold tabular-nums">{workDuration(data.actual_seconds, locale)}</dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">{t("mySchedule.actualNote", locale)}</p>
          </section>
          <ChangeAlerts changes={data.changes} locale={locale} />
          <section aria-labelledby="employee-shifts" className="space-y-2">
            <h2 id="employee-shifts" className="font-semibold">{t("mySchedule.shifts", locale)}</h2>
            {data.shifts.length ? (
              <ul className="space-y-2">
                {data.shifts.map((shift) => (
                  <li
                    key={shift.id}
                    ref={selectedShift === shift.id ? selectedRow : undefined}
                    tabIndex={selectedShift === shift.id ? -1 : undefined}
                    className="flex items-start gap-3 rounded-xl border bg-card p-3 focus:outline-2 focus:outline-blue-600"
                  >
                    <time className="shrink-0 rounded-lg bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground" dateTime={shift.date}>
                      {employeeScheduleDate(shift.date, locale, { ...dateOptions, weekday: "short" })}
                    </time>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-xs font-semibold text-blue-800">{shift.store_name}</p>
                      <p className="text-sm font-bold tabular-nums">{employeeShiftTime(shift.start_time, shift.end_time)}</p>
                      <p className="break-words text-xs text-muted-foreground">{shift.work_item_name}</p>
                    </div>
                    <span className="max-w-[32%] shrink-0 rounded-full bg-muted px-2 py-1 text-center text-xs font-medium">
                      {t(shift.time_changed ? "mySchedule.changed" : shift.status === "CONFIRMED" ? "mySchedule.confirmed" : "mySchedule.assigned", locale)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">{t("mySchedule.empty", locale)}</p>}
          </section>
        </>
      )}
    </div>
  );
}
