import assert from "node:assert/strict";
import test from "node:test";

import { buildDashboardWeekOverview } from "./overview";

const dates = [
  "2026-07-27",
  "2026-07-28",
  "2026-07-29",
  "2026-07-30",
  "2026-07-31",
  "2026-08-01",
  "2026-08-02",
];

test("builds a seven-day schedule and marks satisfied coverage", () => {
  const overview = buildDashboardWeekOverview({
    dates,
    members: [
      { id: "user-a", name: "Maya", desiredWeeklyHours: 8 },
      { id: "user-b", name: "Liam", desiredWeeklyHours: 8 },
    ],
    roleNames: new Map([
      ["barista", "Barista"],
      ["kitchen", "Kitchen"],
    ]),
    patterns: [
      {
        id: "weekend",
        name: "Weekend",
        isActive: true,
        sortOrder: 1,
        weekdays: [6, 0],
        segments: [
          {
            id: "day",
            name: "Day",
            startMin: 540,
            endMin: 1020,
            minHeadcount: 2,
            sortOrder: 1,
            requiredRoleIds: ["barista", "kitchen"],
          },
        ],
      },
    ],
    assignments: [
      {
        id: "shift-a",
        userId: "user-a",
        userName: "Maya",
        workItemName: "Weekend",
        date: "2026-08-01",
        startTime: "09:00",
        endTime: "17:00",
        status: "ASSIGNED",
        unpaidBreakMin: 0,
        roleIds: ["barista"],
      },
      {
        id: "shift-b",
        userId: "user-b",
        userName: "Liam",
        workItemName: "Weekend",
        date: "2026-08-01",
        startTime: "09:00",
        endTime: "17:00",
        status: "CONFIRMED",
        unpaidBreakMin: 0,
        roleIds: ["kitchen"],
      },
    ],
  });

  assert.equal(overview.days.length, 7);
  assert.equal(overview.days[5].status, "covered");
  assert.equal(overview.days[5].assignedStaff, 2);
  assert.equal(overview.summary.coveredSegments, 1);
  assert.equal(overview.summary.warningCount, 1);
});

test("reports missing headcount and roles for an uncovered segment", () => {
  const overview = buildDashboardWeekOverview({
    dates: ["2026-08-02"],
    members: [{ id: "user-a", name: "Maya", desiredWeeklyHours: 4 }],
    roleNames: new Map([["kitchen", "Kitchen"]]),
    patterns: [
      {
        id: "weekend",
        name: "Weekend",
        isActive: true,
        sortOrder: 1,
        weekdays: [0],
        segments: [
          {
            id: "day",
            name: "Day",
            startMin: 540,
            endMin: 1020,
            minHeadcount: 2,
            sortOrder: 1,
            requiredRoleIds: ["kitchen"],
          },
        ],
      },
    ],
    assignments: [],
  });

  assert.equal(overview.days[0].status, "warning");
  assert.equal(overview.days[0].warnings[0].assignedHeadcount, 0);
  assert.deepEqual(overview.days[0].warnings[0].missingRoleNames, ["Kitchen"]);
});

test("calculates paid hours and identifies hours above the desired target", () => {
  const overview = buildDashboardWeekOverview({
    dates: ["2026-07-27"],
    members: [{ id: "user-a", name: "Maya", desiredWeeklyHours: 4 }],
    roleNames: new Map(),
    patterns: [],
    assignments: [
      {
        id: "shift-a",
        userId: "user-a",
        userName: "Maya",
        workItemName: "Opening",
        date: "2026-07-27",
        startTime: "08:00",
        endTime: "13:00",
        status: "ASSIGNED",
        unpaidBreakMin: 30,
        roleIds: [],
      },
    ],
  });

  assert.equal(overview.summary.scheduledHours, 4.5);
  assert.equal(overview.workload[0].status, "over");
});
