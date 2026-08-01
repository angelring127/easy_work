import { evaluateOperatingSegmentCoverage } from "@/lib/schedule/operating-patterns";
import type { OperatingPatternPayload } from "@/lib/validations/schedule/operating-patterns";

export type DashboardCoverageStatus =
  | "covered"
  | "warning"
  | "closed";

export interface DashboardAssignmentInput {
  id: string;
  userId: string;
  userName: string | null;
  workItemName: string | null;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  unpaidBreakMin: number;
  roleIds: string[];
}

export interface DashboardMemberInput {
  id: string;
  name: string | null;
  desiredWeeklyHours: number | null;
}

export interface DashboardShift {
  id: string;
  userId: string;
  userName: string | null;
  workItemName: string | null;
  startTime: string;
  endTime: string;
  status: string;
  paidHours: number;
}

export interface DashboardCoverageWarning {
  segmentId: string;
  segmentName: string;
  startMin: number;
  endMin: number;
  requiredHeadcount: number;
  assignedHeadcount: number;
  missingRoleNames: string[];
}

export interface DashboardDaySummary {
  date: string;
  status: DashboardCoverageStatus;
  assignedStaff: number;
  shiftCount: number;
  scheduledHours: number;
  shifts: DashboardShift[];
  warnings: DashboardCoverageWarning[];
}

export interface DashboardWorkloadSummary {
  userId: string;
  userName: string | null;
  hours: number;
  desiredHours: number | null;
  status: "over" | "onTarget" | "under" | "unset";
}

export interface DashboardWeekOverview {
  days: DashboardDaySummary[];
  workload: DashboardWorkloadSummary[];
  summary: {
    coveredSegments: number;
    totalSegments: number;
    warningCount: number;
    scheduledHours: number;
  };
}

function parseTime(time: string): number {
  const [hour = "0", minute = "0"] = time.split(":");
  return Number(hour) * 60 + Number(minute);
}

function roundHours(minutes: number): number {
  return Math.round((minutes / 60) * 10) / 10;
}

function getPaidMinutes(assignment: DashboardAssignmentInput): number {
  const startMin = parseTime(assignment.startTime);
  let endMin = parseTime(assignment.endTime);
  if (endMin <= startMin) {
    endMin += 24 * 60;
  }
  return Math.max(0, endMin - startMin - assignment.unpaidBreakMin);
}

function getWeekday(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).getDay();
}

function getPatternForDate(
  patterns: OperatingPatternPayload[],
  date: string
): OperatingPatternPayload | null {
  const weekday = getWeekday(date);
  return (
    patterns.find(
      (pattern) => pattern.isActive !== false && pattern.weekdays.includes(weekday)
    ) || null
  );
}

function getWorkloadStatus(
  hours: number,
  desiredHours: number | null
): DashboardWorkloadSummary["status"] {
  if (desiredHours === null) {
    return "unset";
  }
  if (hours > desiredHours) {
    return "over";
  }
  if (hours >= desiredHours * 0.8) {
    return "onTarget";
  }
  return "under";
}

export function buildDashboardWeekOverview({
  dates,
  assignments,
  members,
  patterns,
  roleNames,
}: {
  dates: string[];
  assignments: DashboardAssignmentInput[];
  members: DashboardMemberInput[];
  patterns: OperatingPatternPayload[];
  roleNames: Map<string, string>;
}): DashboardWeekOverview {
  const includedAssignments = assignments.filter(
    (assignment) => assignment.status !== "CANCELLED"
  );
  const minutesByUser = new Map<string, number>();
  let coveredSegments = 0;
  let totalSegments = 0;

  for (const assignment of includedAssignments) {
    minutesByUser.set(
      assignment.userId,
      (minutesByUser.get(assignment.userId) || 0) + getPaidMinutes(assignment)
    );
  }

  const days = dates.map((date): DashboardDaySummary => {
    const dayAssignments = includedAssignments
      .filter((assignment) => assignment.date === date)
      .sort(
        (left, right) =>
          parseTime(left.startTime) - parseTime(right.startTime) ||
          (left.userName || "").localeCompare(right.userName || "")
      );
    const pattern = getPatternForDate(patterns, date);
    const warnings: DashboardCoverageWarning[] = [];

    for (const segment of pattern?.segments || []) {
      totalSegments += 1;
      const coverage = evaluateOperatingSegmentCoverage(
        {
          startMin: segment.startMin,
          endMin: segment.endMin,
          minHeadcount: segment.minHeadcount,
          requiredRoleIds: segment.requiredRoleIds,
        },
        dayAssignments.map((assignment) => ({
          userId: assignment.userId,
          startMin: parseTime(assignment.startTime),
          endMin: parseTime(assignment.endTime),
          roleIds: assignment.roleIds,
        }))
      );

      if (coverage.isSatisfied) {
        coveredSegments += 1;
      } else {
        warnings.push({
          segmentId: segment.id,
          segmentName: segment.name,
          startMin: segment.startMin,
          endMin: segment.endMin,
          requiredHeadcount: segment.minHeadcount,
          assignedHeadcount: coverage.assignedHeadcount,
          missingRoleNames: coverage.missingRoleIds.map(
            (roleId) => roleNames.get(roleId) || roleId
          ),
        });
      }
    }

    const paidMinutes = dayAssignments.reduce(
      (total, assignment) => total + getPaidMinutes(assignment),
      0
    );

    return {
      date,
      status: pattern
        ? warnings.length > 0
          ? "warning"
          : "covered"
        : dayAssignments.length > 0
        ? "covered"
        : "closed",
      assignedStaff: new Set(
        dayAssignments.map((assignment) => assignment.userId)
      ).size,
      shiftCount: dayAssignments.length,
      scheduledHours: roundHours(paidMinutes),
      shifts: dayAssignments.map((assignment) => ({
        id: assignment.id,
        userId: assignment.userId,
        userName: assignment.userName,
        workItemName: assignment.workItemName,
        startTime: assignment.startTime,
        endTime: assignment.endTime,
        status: assignment.status,
        paidHours: roundHours(getPaidMinutes(assignment)),
      })),
      warnings,
    };
  });

  const workload = members
    .map((member): DashboardWorkloadSummary => {
      const hours = roundHours(minutesByUser.get(member.id) || 0);
      return {
        userId: member.id,
        userName: member.name,
        hours,
        desiredHours: member.desiredWeeklyHours,
        status: getWorkloadStatus(hours, member.desiredWeeklyHours),
      };
    })
    .sort(
      (left, right) =>
        right.hours - left.hours ||
        (left.userName || "").localeCompare(right.userName || "")
    );

  return {
    days,
    workload,
    summary: {
      coveredSegments,
      totalSegments,
      warningCount: totalSegments - coveredSegments,
      scheduledHours: roundHours(
        Array.from(minutesByUser.values()).reduce(
          (total, minutes) => total + minutes,
          0
        )
      ),
    },
  };
}
