export type AttendanceAction =
  | "clock_in"
  | "clock_out"
  | "break_start"
  | "break_end"
  | "adjust"
  | "request"
  | "reject";

export interface AttendanceBreak {
  id: string;
  start_at: string;
  end_at: string | null;
  original_end_at: string | null;
}

export interface AttendanceValues {
  clockInAt: string | null;
  clockOutAt: string | null;
  breakSeconds: number;
  breakEndAt: string | null;
}

export interface AttendanceSnapshot {
  clock_in_at: string | null;
  clock_out_at: string | null;
  break_seconds: number;
  breaks: AttendanceBreak[];
}

export interface CurrentAttendance {
  store_id: string;
  worked_seconds: number;
  break_elapsed_seconds: number | null;
}

export interface AttendanceEvent {
  id: string;
  kind: AttendanceAction;
  recorded_at: string;
  before_values: AttendanceSnapshot;
  after_values: AttendanceSnapshot & { requested?: AttendanceValues };
  reason: string | null;
}

export interface AttendanceRequest {
  id: string;
  requested_at: string;
  proposed_values: AttendanceValues;
  reason: string;
}

export interface AttendanceRow extends AttendanceSnapshot {
  id: string | null;
  store_id: string;
  member_id: string;
  member_name: string | null;
  assignment_id: string | null;
  work_date: string;
  planned_start: string | null;
  planned_end: string | null;
  planned_break_seconds: number;
  adjusted: boolean;
  reviewed: boolean;
  version: number;
  history: AttendanceEvent[];
  request: AttendanceRequest | null;
}

export interface AttendanceMember {
  id: string;
  name: string | null;
  is_guest: boolean;
}

export interface AttendanceOverview {
  timezone: string;
  is_manager: boolean;
  member_id: string | null;
  today: string;
  date: string;
  to: string;
  now: string;
  rows: AttendanceRow[];
  members: AttendanceMember[];
}

export interface AttendanceAnalyticsStore {
  id: string;
  name: string;
  timezone: string;
}

export interface AttendanceAnalyticsRow extends Omit<
  AttendanceRow,
  "request" | "history"
> {
  identity_key: string;
  account_linked: boolean;
  request: boolean;
}

export interface AttendanceAnalyticsOverview {
  date: string;
  to: string;
  now: string;
  stores: AttendanceAnalyticsStore[];
  rows: AttendanceAnalyticsRow[];
}

type AttendanceSummaryRow = Omit<AttendanceRow, "request" | "history"> & {
  request: AttendanceRequest | boolean | null;
};

export interface AttendanceMutation extends Partial<AttendanceValues> {
  action: AttendanceAction;
  operationId: string;
  version: number;
  recordId?: string | null;
  assignmentId?: string | null;
  memberId?: string;
  date?: string;
  reason?: string;
  requestId?: string;
}

export type AttendanceState =
  | "upcoming"
  | "missingIn"
  | "working"
  | "onBreak"
  | "missingOut"
  | "normal"
  | "variance"
  | "unscheduled";
const toleranceSeconds = 10 * 60;

export const elapsedSeconds = (start: string, end: string | number) =>
  Math.floor(
    ((typeof end === "string" ? Date.parse(end) : end) - Date.parse(start)) /
      1000,
  );

export const activeBreak = (row: AttendanceSnapshot) =>
  row.breaks.find((entry) => !entry.end_at);
export const recordedBreakSeconds = (row: AttendanceSnapshot) =>
  row.breaks.reduce(
    (total, entry) =>
      total + (entry.end_at ? elapsedSeconds(entry.start_at, entry.end_at) : 0),
    0,
  );

export function plannedSeconds(row: AttendanceSummaryRow): number | null {
  if (!row.planned_start || !row.planned_end) return null;
  return Math.max(
    0,
    elapsedSeconds(row.planned_start, row.planned_end) -
      row.planned_break_seconds,
  );
}

export function actualSeconds(row: AttendanceSnapshot): number | null {
  if (!row.clock_in_at || !row.clock_out_at || activeBreak(row)) return null;
  return Math.max(
    0,
    elapsedSeconds(row.clock_in_at, row.clock_out_at) - row.break_seconds,
  );
}

export function liveBreakSeconds(
  row: AttendanceSnapshot,
  now: number,
): number | null {
  if (!row.clock_in_at) return null;
  const open = activeBreak(row);
  return (
    row.break_seconds +
    (open ? Math.max(0, elapsedSeconds(open.start_at, now)) : 0)
  );
}

export function attendanceState(
  row: AttendanceSummaryRow,
  now: number,
): AttendanceState {
  if (!row.clock_in_at) {
    return row.planned_start &&
      elapsedSeconds(row.planned_start, now) > toleranceSeconds
      ? "missingIn"
      : "upcoming";
  }
  if (!row.clock_out_at) {
    if (
      row.planned_end &&
      elapsedSeconds(row.planned_end, now) > toleranceSeconds
    )
      return "missingOut";
    return activeBreak(row) ? "onBreak" : "working";
  }
  const planned = plannedSeconds(row);
  if (planned === null) return "unscheduled";
  const actual = actualSeconds(row);
  if (actual === null) return "variance";
  const gaps = [
    elapsedSeconds(row.planned_start, row.clock_in_at),
    elapsedSeconds(row.planned_end, row.clock_out_at),
    actual - planned,
    row.break_seconds - row.planned_break_seconds,
  ];
  return gaps.some((gap) => Math.abs(gap) > toleranceSeconds)
    ? "variance"
    : "normal";
}

export function needsReview(row: AttendanceSummaryRow, now: number): boolean {
  const state = attendanceState(row, now);
  return (
    Boolean(row.request) ||
    state === "missingIn" ||
    state === "missingOut" ||
    (!row.reviewed &&
      (state === "variance" ||
        (!row.planned_start && Boolean(row.clock_in_at))))
  );
}

export function summarizeAttendance(rows: AttendanceSummaryRow[], now: number) {
  return rows.reduce(
    (summary, row) => {
      const planned = plannedSeconds(row);
      const actual = actualSeconds(row);
      summary.planned += planned ?? 0;
      summary.confirmed += actual ?? 0;
      if (actual !== null) {
        summary.completed += 1;
        if (planned !== null) {
          summary.comparable += planned;
          summary.comparableActual += actual;
        }
      }
      if (needsReview(row, now)) summary.review += 1;
      if (row.clock_in_at && !row.clock_out_at) summary.active += 1;
      if (activeBreak(row)) summary.breaking += 1;
      return summary;
    },
    {
      planned: 0,
      confirmed: 0,
      comparable: 0,
      comparableActual: 0,
      completed: 0,
      review: 0,
      active: 0,
      breaking: 0,
    },
  );
}

export function localDateTime(
  value: string | number,
  timezone: string,
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (name: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === name)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`;
}

// Local inputs are store-zone wall times, regardless of the browser's zone.
// Return every valid instant so the UI can disambiguate a repeated DST hour.
export function storeTimeCandidates(value: string, timezone: string): string[] {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value))
    return [];
  const full = value.length === 16 ? `${value}:00` : value;
  const wall = Date.parse(`${full}Z`);
  if (!Number.isFinite(wall)) return [];
  const offsets = new Set<number>();
  for (const day of [-1, 0, 1]) {
    const sample = wall + day * 86400000;
    offsets.add(Date.parse(`${localDateTime(sample, timezone)}Z`) - sample);
  }
  return Array.from(offsets)
    .map((offset) => wall - offset)
    .filter((instant) => localDateTime(instant, timezone) === full)
    .sort((a, b) => a - b)
    .map((instant) => new Date(instant).toISOString());
}

export function rowKey(
  row: Pick<AttendanceRow, "id" | "assignment_id" | "member_id" | "work_date">,
) {
  return row.id ?? row.assignment_id ?? `${row.member_id}:${row.work_date}`;
}
