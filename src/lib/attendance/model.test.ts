import assert from "node:assert/strict";
import test from "node:test";
import {
  activeBreak,
  actualSeconds,
  attendanceState,
  liveBreakSeconds,
  needsReview,
  plannedSeconds,
  storeTimeCandidates,
  summarizeAttendance,
  type AttendanceRow,
} from "./model";

const planned: AttendanceRow = {
  id: null,
  store_id: "store",
  member_id: "member",
  member_name: "Employee",
  assignment_id: "shift",
  work_date: "2026-09-25",
  planned_start: "2026-09-25T09:00:00Z",
  planned_end: "2026-09-25T17:00:00Z",
  planned_break_seconds: 1800,
  clock_in_at: null,
  clock_out_at: null,
  break_seconds: 0,
  adjusted: false,
  reviewed: false,
  version: 0,
  breaks: [],
  history: [],
  request: null,
};
const now = Date.parse("2026-09-25T17:05:00Z");

test("completed shifts deduct all recorded unpaid breaks and compare break deviations", () => {
  const row = {
    ...planned,
    clock_in_at: "2026-09-25T09:00:00Z",
    clock_out_at: "2026-09-25T17:00:00Z",
    break_seconds: 2700,
    breaks: [
      {
        id: "one",
        start_at: "2026-09-25T12:00:00Z",
        end_at: "2026-09-25T12:20:00Z",
        original_end_at: "2026-09-25T12:20:00Z",
      },
      {
        id: "two",
        start_at: "2026-09-25T15:00:00Z",
        end_at: "2026-09-25T15:25:00Z",
        original_end_at: "2026-09-25T15:25:00Z",
      },
    ],
  };
  assert.equal(plannedSeconds(row), 27000);
  assert.equal(actualSeconds(row), 26100);
  assert.equal(attendanceState(row, now), "variance");
  assert.equal(needsReview(row, now), true);
  assert.equal(needsReview({ ...row, reviewed: true }, now), false);
});

test("an open break contributes elapsed time but never confirmed hours", () => {
  const row = {
    ...planned,
    clock_in_at: "2026-09-25T09:00:00Z",
    break_seconds: 1200,
    breaks: [
      {
        id: "open",
        start_at: "2026-09-25T15:00:00Z",
        end_at: null,
        original_end_at: null,
      },
    ],
  };
  const time = Date.parse("2026-09-25T15:10:30Z");
  assert.equal(activeBreak(row)?.id, "open");
  assert.equal(liveBreakSeconds(row, time), 1830);
  assert.equal(attendanceState(row, time), "onBreak");
  assert.equal(actualSeconds(row), null);
  assert.deepEqual(summarizeAttendance([row], time), {
    planned: 27000,
    confirmed: 0,
    comparable: 0,
    comparableActual: 0,
    completed: 0,
    review: 0,
    active: 1,
    breaking: 1,
  });
  assert.equal(
    attendanceState(row, Date.parse("2026-09-25T17:11:00Z")),
    "missingOut",
  );
});

test("missing punches and unscheduled records do not distort comparable totals", () => {
  const unscheduled = {
    ...planned,
    assignment_id: null,
    planned_start: null,
    planned_end: null,
    planned_break_seconds: 0,
    clock_in_at: "2026-09-25T13:00:00Z",
    clock_out_at: "2026-09-25T14:00:00Z",
  };
  assert.equal(attendanceState(planned, now), "missingIn");
  assert.equal(attendanceState(unscheduled, now), "unscheduled");
  const summary = summarizeAttendance([planned, unscheduled], now);
  assert.equal(summary.confirmed, 3600);
  assert.equal(summary.planned, 27000);
  assert.equal(summary.comparable, 0);
  assert.equal(summary.comparableActual, 0);
  assert.equal(summary.review, 2);
});

test("store-local inputs use the store's timezone and identify DST gaps and repeated time", () => {
  assert.deepEqual(
    storeTimeCandidates("2026-09-25T09:00", "America/Vancouver"),
    ["2026-09-25T16:00:00.000Z"],
  );
  assert.deepEqual(
    storeTimeCandidates("2026-03-08T02:30", "America/Vancouver"),
    [],
  );
  assert.deepEqual(
    storeTimeCandidates("2026-11-01T01:30", "America/Vancouver"),
    ["2026-11-01T08:30:00.000Z", "2026-11-01T09:30:00.000Z"],
  );
});
