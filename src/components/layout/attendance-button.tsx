"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock3 } from "lucide-react";
import Link from "next/link";
import { a, breakDuration, workDuration } from "@/components/attendance/attendance-shared";
import { useAuth } from "@/contexts/auth-context";
import { useStore } from "@/contexts/store-context";
import type { CurrentAttendance } from "@/lib/attendance/model";
import { isValidLocale } from "@/lib/i18n-config";
import { cn } from "@/lib/utils";

export function AttendanceButton({ locale, className }: { locale: string; className?: string }) {
  const { user, loading, isProcessingInvite } = useAuth();
  const { accessibleStores, currentStore, selectStore } = useStore();
  const visible = Boolean(
    user && !loading && !isProcessingInvite && isValidLocale(locale),
  );
  const query = useQuery({
    queryKey: ["attendance", "current", user?.id],
    enabled: visible,
    queryFn: async ({ signal }): Promise<CurrentAttendance | null> => {
      const response = await fetch("/api/attendance?scope=current", {
        signal,
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Attendance status unavailable");
      const result = await response.json();
      return result.data;
    },
    staleTime: 0,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  const shift = query.isError ? null : query.data;
  const [clock, setClock] = useState(Date.now);

  useEffect(() => {
    if (!visible || !shift) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [visible, shift]);

  if (!visible || !isValidLocale(locale)) return null;

  const activeStore = accessibleStores.find((store) => store.id === shift?.store_id);
  const resting = Boolean(shift && shift.break_elapsed_seconds !== null);
  const elapsed = Math.max(0, Math.floor((clock - query.dataUpdatedAt) / 1000));
  const work = shift
    ? a("workElapsed", locale, {
        duration: workDuration(shift.worked_seconds + (resting ? 0 : elapsed), locale),
      })
    : null;
  const rest = shift?.break_elapsed_seconds != null
    ? a("breakElapsed", locale, {
        duration: breakDuration(shift.break_elapsed_seconds + elapsed, locale),
      })
    : null;
  let status = "offDuty";
  if (query.isError) status = "statusUnavailable";
  else if (query.isPending) status = "statusLoading";
  else if (shift) status = resting ? "onBreak" : "working";
  const label = [a("title", locale), a(status, locale), activeStore?.name, work, rest]
    .filter(Boolean).join(" · ");

  return (
    <Link
      href={`/${locale}/attendance`}
      aria-label={label}
      title={activeStore?.name}
      className={cn(
        "inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3",
        className,
      )}
      onClick={() => {
        if (activeStore && activeStore.id !== currentStore?.id) {
          selectStore(activeStore);
        }
      }}
    >
      <span className="relative shrink-0" aria-hidden>
        <Clock3 className="size-4" />
        {shift && (
          <span className={cn("absolute -right-0.5 -top-0.5 size-2 rounded-full", resting ? "bg-amber-500" : "bg-emerald-500")} />
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-y-0.5 leading-tight tabular-nums sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
        <span className={cn("font-medium", shift && "hidden sm:inline")}>
          {shift ? a(status, locale) : a("shortcut", locale)}
        </span>
        {work && <span>{work}</span>}
        {rest && <span>{rest}</span>}
      </span>
    </Link>
  );
}
