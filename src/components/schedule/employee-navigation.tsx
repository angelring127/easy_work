"use client";

import Link from "next/link";
import { CalendarDays, Clock3, House } from "lucide-react";
import { t, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function EmployeeNavigation({ locale, current }: {
  locale: Locale;
  current: "dashboard" | "my-schedule" | "attendance";
}) {
  const items = [
    { id: "dashboard", path: "dashboard", label: "mySchedule.home", icon: House },
    { id: "my-schedule", path: "my-schedule", label: "mySchedule.title", icon: CalendarDays },
    { id: "attendance", path: "attendance?view=mine", label: "attendance.mine", icon: Clock3 },
  ];
  return (
    <nav aria-label={t("mySchedule.navigation", locale)} className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-1 border-t bg-background/95 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
      {items.map(({ id, path, label, icon: Icon }) => (
        <Link
          key={id}
          href={`/${locale}/${path}`}
          aria-current={id === current ? "page" : undefined}
          className={cn("flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center text-xs font-medium text-muted-foreground hover:bg-accent", id === current && "bg-blue-50 text-blue-800")}
        >
          <Icon className="size-4" aria-hidden="true" />
          {t(label, locale)}
        </Link>
      ))}
    </nav>
  );
}
