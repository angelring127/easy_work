"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Clock3 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { a, breakDuration, workDuration } from "@/components/attendance/attendance-shared";
import { useAuth } from "@/contexts/auth-context";
import { useStore } from "@/contexts/store-context";
import type { CurrentAttendance } from "@/lib/attendance/model";
import { isValidLocale } from "@/lib/i18n-config";

export function AttendanceBar() {
  const [, locale, section, subsection] = usePathname().split("/");
  const { user, loading, isProcessingInvite } = useAuth();
  const { accessibleStores, currentStore, selectStore } = useStore();
  const visible = Boolean(
    user && !loading && !isProcessingInvite && isValidLocale(locale) && section &&
      !["login", "signup", "auth", "invites"].includes(section) &&
      !(section === "admin" && subsection === "login"),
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
  let status = "offDuty";
  if (query.isError) status = "statusUnavailable";
  else if (query.isPending) status = "statusLoading";
  else if (shift) status = resting ? "onBreak" : "working";

  return (
    <div className="sticky top-0 z-40 border-b bg-background/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex min-h-11 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 text-sm sm:px-6 lg:px-8">
        <Link
          href={`/${locale}/attendance`}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md text-sm font-semibold text-primary outline-offset-4 hover:underline focus-visible:outline-2"
          onClick={() => {
            if (activeStore && activeStore.id !== currentStore?.id) {
              selectStore(activeStore);
            }
          }}
        >
          <Clock3 className="size-4" aria-hidden />
          {a("title", locale)}
          <ChevronRight className="size-3.5" aria-hidden />
        </Link>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm">
          <span role="status" className="inline-flex items-center gap-1.5 font-medium">
            <span aria-hidden className={`size-2 rounded-full ${resting ? "bg-amber-500" : shift ? "bg-emerald-500" : "bg-muted-foreground"}`} />
            {a(status, locale)}
          </span>
          {activeStore && <span className="max-w-36 truncate text-muted-foreground">{activeStore.name}</span>}
          {shift && (
            <span className="tabular-nums">
              {a("workElapsed", locale, { duration: workDuration(shift.worked_seconds + (resting ? 0 : elapsed), locale) })}
            </span>
          )}
          {shift?.break_elapsed_seconds != null && (
            <span className="tabular-nums text-muted-foreground">
              {a("breakElapsed", locale, { duration: breakDuration(shift.break_elapsed_seconds + elapsed, locale) })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
