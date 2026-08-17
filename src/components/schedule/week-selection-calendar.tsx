"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { enUS, ja, ko } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { t, type Locale } from "@/lib/i18n";

const dateLocales = { ko, en: enUS, ja };
const EMPTY_WEEKS: Date[] = [];

type SelectionMode = "single" | "multiple";

interface WeekSelectionCalendarProps {
  locale: Locale;
  selectedWeeks: Date[];
  onSelectedWeeksChange: (weeks: Date[]) => void;
  selectionMode: SelectionMode;
  initialMonth: Date;
  selectionLabel: string;
  minWeekStart?: Date;
  maxWeekStart?: Date;
  disabledWeekStarts?: Date[];
}

const normalizeWeek = (date: Date) =>
  startOfWeek(date, { weekStartsOn: 1 });

const weekKey = (date: Date) => format(normalizeWeek(date), "yyyy-MM-dd");

export function WeekSelectionCalendar({
  locale,
  selectedWeeks,
  onSelectedWeeksChange,
  selectionMode,
  initialMonth,
  selectionLabel,
  minWeekStart,
  maxWeekStart,
  disabledWeekStarts = EMPTY_WEEKS,
}: WeekSelectionCalendarProps) {
  const initialMonthKey = format(initialMonth, "yyyy-MM");
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(initialMonth)
  );
  const dateLocale = dateLocales[locale];

  useEffect(() => {
    const [year, month] = initialMonthKey.split("-").map(Number);
    setVisibleMonth(new Date(year, month - 1, 1));
  }, [initialMonthKey]);

  const selectedKeys = useMemo(
    () => new Set(selectedWeeks.map(weekKey)),
    [selectedWeeks]
  );
  const disabledKeys = useMemo(
    () => new Set(disabledWeekStarts.map(weekKey)),
    [disabledWeekStarts]
  );
  const normalizedMin = minWeekStart ? normalizeWeek(minWeekStart) : null;
  const normalizedMax = maxWeekStart ? normalizeWeek(maxWeekStart) : null;
  const calendarStart = startOfWeek(startOfMonth(visibleMonth), {
    weekStartsOn: 1,
  });
  const weekStarts = Array.from({ length: 6 }, (_, index) =>
    addWeeks(calendarStart, index)
  );
  const weekdayDates = eachDayOfInterval({
    start: calendarStart,
    end: addDays(calendarStart, 6),
  });

  const isWeekDisabled = (weekStart: Date) => {
    const normalized = normalizeWeek(weekStart);
    return (
      disabledKeys.has(weekKey(normalized)) ||
      (normalizedMin ? isBefore(normalized, normalizedMin) : false) ||
      (normalizedMax ? isAfter(normalized, normalizedMax) : false)
    );
  };

  const formatWeekRange = (weekStart: Date) => {
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    return `${format(weekStart, "PP", { locale: dateLocale })} - ${format(
      weekEnd,
      "PP",
      { locale: dateLocale }
    )}`;
  };

  const toggleWeek = (weekStart: Date) => {
    const normalized = normalizeWeek(weekStart);
    const key = weekKey(normalized);

    if (selectionMode === "single") {
      onSelectedWeeksChange(selectedKeys.has(key) ? [] : [normalized]);
      return;
    }

    const nextWeeks = selectedKeys.has(key)
      ? selectedWeeks.filter((week) => weekKey(week) !== key)
      : [...selectedWeeks, normalized];

    onSelectedWeeksChange(
      nextWeeks.sort(
        (a, b) => normalizeWeek(a).getTime() - normalizeWeek(b).getTime()
      )
    );
  };

  return (
    <div
      className="rounded-lg border bg-background p-3"
      role="group"
      aria-label={selectionLabel}
      data-testid="week-selection-calendar"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 w-11 p-0 touch-manipulation"
          onClick={() => setVisibleMonth((month) => subMonths(month, 1))}
          aria-label={t("schedule.calendar.previousMonth", locale)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        <div className="text-sm font-semibold" aria-live="polite">
          {format(visibleMonth, "LLLL yyyy", { locale: dateLocale })}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 w-11 p-0 touch-manipulation"
          onClick={() => setVisibleMonth((month) => addMonths(month, 1))}
          aria-label={t("schedule.calendar.nextMonth", locale)}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1" aria-hidden="true">
        {weekdayDates.map((day) => (
          <div
            key={format(day, "yyyy-MM-dd")}
            className="py-1 text-center text-xs font-medium text-muted-foreground"
          >
            {format(day, "EEEEE", { locale: dateLocale })}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {weekStarts.map((weekStart) => {
          const normalized = normalizeWeek(weekStart);
          const key = weekKey(normalized);
          const selected = selectedKeys.has(key);
          const disabled = isWeekDisabled(normalized);
          const days = eachDayOfInterval({
            start: normalized,
            end: endOfWeek(normalized, { weekStartsOn: 1 }),
          });

          return (
            <button
              key={key}
              type="button"
              className={cn(
                "grid min-h-[44px] w-full grid-cols-7 gap-1 rounded-md border p-1 text-sm transition-colors",
                "touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-transparent hover:border-border hover:bg-muted",
                disabled && "cursor-not-allowed opacity-40 hover:border-transparent hover:bg-transparent"
              )}
              onClick={() => toggleWeek(normalized)}
              disabled={disabled}
              aria-pressed={selected}
              aria-label={`${selectionLabel}: ${formatWeekRange(normalized)}`}
              data-week-start={key}
            >
              {days.map((day) => (
                <span
                  key={format(day, "yyyy-MM-dd")}
                  className={cn(
                    "flex min-h-9 items-center justify-center rounded-sm",
                    !isSameMonth(day, visibleMonth) && "opacity-55",
                    selected ? "font-semibold" : "bg-muted/40"
                  )}
                >
                  {format(day, "d", { locale: dateLocale })}
                </span>
              ))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
