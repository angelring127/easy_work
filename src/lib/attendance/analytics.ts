import {
  actualSeconds,
  plannedSeconds,
  summarizeAttendance,
  type AttendanceAnalyticsRow,
} from "./model";
import type { Store } from "@/lib/supabase/types";

// Navigation hint only. The database function checks current management access.
export function hasManagedAttendanceStore(stores: Store[], userId?: string) {
  if (!userId) return false;
  return stores.some(
    (store) =>
      store.status === "ACTIVE" &&
      (store.owner_id === userId ||
        ["MASTER", "SUB_MANAGER", "SUB"].includes(store.user_role ?? "")),
  );
}

export function summarizeAnalytics(
  rows: AttendanceAnalyticsRow[],
  now: number,
) {
  const summary = summarizeAttendance(rows, now);
  const comparableCount = rows.filter(
    (row) => plannedSeconds(row) !== null && actualSeconds(row) !== null,
  ).length;

  return {
    ...summary,
    totalGap: summary.confirmed - summary.planned,
    comparableGap: comparableCount
      ? summary.comparableActual - summary.comparable
      : null,
    incomplete: rows.length - summary.completed,
  };
}

export function groupAttendanceByEmployee(
  rows: AttendanceAnalyticsRow[],
  now: number,
) {
  const byEmployee = new Map<string, AttendanceAnalyticsRow[]>();
  for (const row of rows) {
    const entries = byEmployee.get(row.identity_key);
    if (entries) entries.push(row);
    else byEmployee.set(row.identity_key, [row]);
  }

  return Array.from(byEmployee, ([identityKey, entries]) => {
    const byStore = new Map<string, AttendanceAnalyticsRow[]>();
    for (const row of entries) {
      const storeRows = byStore.get(row.store_id);
      if (storeRows) storeRows.push(row);
      else byStore.set(row.store_id, [row]);
    }
    const mostRecent = entries.reduce((latest, row) =>
      row.work_date > latest.work_date && row.member_name ? row : latest,
    );
    return {
      identityKey,
      name:
        mostRecent.member_name ||
        entries.find((row) => row.member_name)?.member_name ||
        null,
      accountLinked: entries[0].account_linked,
      summary: summarizeAnalytics(entries, now),
      stores: Array.from(byStore, ([storeId, storeRows]) => ({
        storeId,
        rows: storeRows,
        summary: summarizeAnalytics(storeRows, now),
      })),
    };
  }).sort(
    (left, right) =>
      right.summary.confirmed - left.summary.confirmed ||
      (left.name ?? "").localeCompare(right.name ?? "") ||
      left.identityKey.localeCompare(right.identityKey),
  );
}

export type AttendanceEmployeeSummary = ReturnType<
  typeof groupAttendanceByEmployee
>[number];
