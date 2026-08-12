import assert from "node:assert/strict";
import test from "node:test";
import {
  aggregateWorkHours,
  calculatePaidMinutes,
  type WorkHoursAssignment,
} from "./work-hours";

const assignments: WorkHoursAssignment[] = [
  {
    userId: "user-a",
    userName: "Alex",
    date: "2026-08-10",
    startTime: "09:00",
    endTime: "17:00",
    unpaidBreakMin: 30,
  },
  {
    userId: "user-b",
    userName: "Blair",
    date: "2026-08-11",
    startTime: "10:00",
    endTime: "16:00",
    unpaidBreakMin: 0,
  },
  {
    userId: "user-a",
    userName: "Alex",
    date: "2026-08-03",
    startTime: "09:00",
    endTime: "14:00",
    unpaidBreakMin: 0,
  },
];

test("calculatePaidMinutes handles unpaid breaks and overnight assignments", () => {
  assert.equal(calculatePaidMinutes(assignments[0]), 450);
  assert.equal(
    calculatePaidMinutes({
      ...assignments[0],
      startTime: "22:00",
      endTime: "02:00",
      unpaidBreakMin: 30,
    }),
    210
  );
});

test("aggregateWorkHours returns totals, rankings, and zero-filled daily points", () => {
  const result = aggregateWorkHours(assignments, {
    weekFrom: "2026-08-10",
    weekTo: "2026-08-16",
    monthFrom: "2026-08-01",
    monthTo: "2026-08-31",
  });

  assert.deepEqual(result.summary, {
    weeklyTotalHours: 13.5,
    monthlyTotalHours: 18.5,
  });
  assert.deepEqual(result.weeklyByUser, [
    { userId: "user-a", userName: "Alex", hours: 7.5 },
    { userId: "user-b", userName: "Blair", hours: 6 },
  ]);
  assert.equal(result.weeklyByDay.length, 7);
  assert.deepEqual(result.weeklyByDay.slice(0, 3), [
    { date: "2026-08-10", hours: 7.5 },
    { date: "2026-08-11", hours: 6 },
    { date: "2026-08-12", hours: 0 },
  ]);
});
