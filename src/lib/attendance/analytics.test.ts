import assert from "node:assert/strict";
import test from "node:test";
import { groupAttendanceByEmployee, summarizeAnalytics } from "./analytics";
import type { AttendanceAnalyticsRow } from "./model";

const now = Date.parse("2026-09-26T12:00:00Z");
const branchA: AttendanceAnalyticsRow = {
  id: "record-a",
  store_id: "a",
  member_id: "member-a",
  member_name: "윤지원",
  identity_key: "account:one",
  account_linked: true,
  assignment_id: "shift-a",
  work_date: "2026-09-25",
  planned_start: "2026-09-25T09:00:00Z",
  planned_end: "2026-09-25T13:00:00Z",
  planned_break_seconds: 1800,
  clock_in_at: "2026-09-25T09:00:00Z",
  clock_out_at: "2026-09-25T13:00:00Z",
  break_seconds: 1800,
  adjusted: false,
  reviewed: false,
  version: 2,
  breaks: [],
  request: false,
};
const branchB: AttendanceAnalyticsRow = {
  ...branchA,
  id: "record-b",
  store_id: "b",
  member_id: "member-b",
  assignment_id: "shift-b",
  planned_start: "2026-09-25T14:00:00Z",
  planned_end: "2026-09-25T18:00:00Z",
  clock_in_at: "2026-09-25T14:00:00Z",
  clock_out_at: "2026-09-25T18:30:00Z",
};

test("the same account across two branches has one employee total and per-branch breakdown", () => {
  const employees = groupAttendanceByEmployee([branchA, branchB], now);
  assert.equal(employees.length, 1);
  const employee = employees[0];
  assert.equal(employee.stores.length, 2);
  assert.equal(employee.summary.planned, 7 * 3600);
  assert.equal(employee.summary.confirmed, 7.5 * 3600);
  assert.equal(employee.summary.totalGap, 1800);
  assert.equal(employee.summary.comparableGap, 1800);
  assert.equal(employee.stores[0].summary.confirmed, 3.5 * 3600);
  assert.equal(employee.stores[1].summary.confirmed, 4 * 3600);
});

test("a shift missed in branch A and unscheduled work in branch B are counted separately", () => {
  const missing = {
    ...branchA,
    id: null,
    clock_in_at: null,
    clock_out_at: null,
    break_seconds: 0,
  };
  const unscheduled = {
    ...branchB,
    assignment_id: null,
    planned_start: null,
    planned_end: null,
    planned_break_seconds: 0,
    clock_out_at: "2026-09-25T18:00:00Z",
  };
  const [employee] = groupAttendanceByEmployee([missing, unscheduled], now);
  assert.equal(employee.summary.planned, 3.5 * 3600);
  assert.equal(employee.summary.confirmed, 3.5 * 3600);
  assert.equal(employee.summary.totalGap, 0);
  assert.equal(employee.summary.comparableGap, null);
  assert.equal(employee.summary.incomplete, 1);
  assert.equal(employee.summary.review, 2);
  assert.equal(employee.stores[0].summary.totalGap, -3.5 * 3600);
  assert.equal(employee.stores[1].summary.totalGap, 3.5 * 3600);
});

test("same names and unlinked guest identities in other branches are never merged", () => {
  const differentAccount = { ...branchB, identity_key: "account:two" };
  const guestA = {
    ...branchA,
    member_id: "guest-a",
    identity_key: "member:a:guest-a",
    account_linked: false,
  };
  const guestB = {
    ...branchB,
    member_id: "guest-b",
    identity_key: "member:b:guest-b",
    account_linked: false,
  };
  const employees = groupAttendanceByEmployee(
    [branchA, differentAccount, guestA, guestB],
    now,
  );
  assert.equal(employees.length, 4);
  assert.equal(employees.filter((entry) => !entry.accountLinked).length, 2);
});

test("open shifts and breaks affect incomplete counts but not confirmed or comparable actual totals", () => {
  const open = {
    ...branchB,
    clock_out_at: null,
    breaks: [
      {
        id: "break",
        start_at: "2026-09-25T15:00:00Z",
        end_at: null,
        original_end_at: null,
      },
    ],
  };
  const result = summarizeAnalytics([branchA, open], now);
  assert.equal(result.planned, 7 * 3600);
  assert.equal(result.confirmed, 3.5 * 3600);
  assert.equal(result.totalGap, -3.5 * 3600);
  assert.equal(result.comparableGap, 0);
  assert.equal(result.incomplete, 1);
});
