import { addWeeks, format, isValid, parseISO, startOfWeek } from "date-fns";
import type { Locale } from "@/lib/i18n";

export interface EmployeeShift {
  id: string;
  store_id: string;
  store_name: string;
  date: string;
  work_item_name: string;
  start_time: string;
  end_time: string;
  status: "ASSIGNED" | "CONFIRMED";
  time_changed?: boolean;
}

export interface EmployeeScheduleChange {
  id: string;
  assignment_id: string;
  work_date: string;
  store_name: string;
  previous_start: string;
  previous_end: string;
  new_start: string;
  new_end: string;
  created_at: string;
  read_at: string | null;
  can_open: boolean;
}

export interface EmployeeSchedule {
  week_start: string;
  week_end: string;
  planned_seconds: number;
  actual_seconds: number;
  shifts: EmployeeShift[];
  next_shift: EmployeeShift | null;
  changes: EmployeeScheduleChange[];
}

export function employeeWeek(value?: string | null, offset = 0) {
  const date = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseISO(value) : new Date();
  return format(addWeeks(startOfWeek(isValid(date) ? date : new Date(), { weekStartsOn: 1 }), offset), "yyyy-MM-dd");
}

export function employeeScheduleDate(value: string, locale: Locale, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, options).format(parseISO(value));
}

export function employeeShiftTime(start: string, end: string) {
  return `${start.slice(0, 5)}–${end.slice(0, 5)}`;
}

export function shiftInputTime(time: string) {
  const minutes = time.slice(0, 5);
  return minutes === "24:00" ? "00:00" : minutes;
}

export function editedShiftTimes(
  original: { startTime: string; endTime: string },
  start: string,
  end: string,
): { start_time?: string; end_time?: string } {
  return {
    ...(start !== shiftInputTime(original.startTime) ? { start_time: start } : {}),
    ...(end !== shiftInputTime(original.endTime) ? { end_time: end } : {}),
  };
}
