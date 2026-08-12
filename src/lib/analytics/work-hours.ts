export interface WorkHoursAssignment {
  userId: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  unpaidBreakMin: number;
}

export interface AnalyticsUserHours {
  userId: string;
  userName: string;
  hours: number;
}

export interface AnalyticsDayHours {
  date: string;
  hours: number;
}

interface AggregateWorkHoursOptions {
  weekFrom: string;
  weekTo: string;
  monthFrom: string;
  monthTo: string;
}

const parseMinutes = (time: string): number => {
  const [hourStr, minuteStr] = time.split(":");
  const hours = Number(hourStr);
  const minutes = Number(minuteStr);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
};

export const calculatePaidMinutes = (assignment: WorkHoursAssignment): number => {
  const startMin = parseMinutes(assignment.startTime);
  let endMin = parseMinutes(assignment.endTime);

  if (endMin <= startMin) {
    endMin += 24 * 60;
  }

  const grossMinutes = endMin - startMin;
  if (assignment.unpaidBreakMin >= grossMinutes) {
    return grossMinutes;
  }

  return Math.max(0, grossMinutes - assignment.unpaidBreakMin);
};

const toOneDecimalHours = (minutes: number): number =>
  Math.round((minutes / 60) * 10) / 10;

const dateKeysBetween = (from: string, to: string): string[] => {
  if (from > to) return [];

  const keys: string[] = [];
  const current = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);

  while (current <= end) {
    keys.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return keys;
};

const toUserHours = (
  values: Map<string, { userName: string; minutes: number }>
): AnalyticsUserHours[] =>
  Array.from(values.entries())
    .map(([userId, value]) => ({
      userId,
      userName: value.userName,
      hours: toOneDecimalHours(value.minutes),
    }))
    .sort((a, b) => b.hours - a.hours || a.userName.localeCompare(b.userName));

export function aggregateWorkHours(
  assignments: WorkHoursAssignment[],
  options: AggregateWorkHoursOptions
) {
  const weeklyByUserMinutes = new Map<
    string,
    { userName: string; minutes: number }
  >();
  const monthlyByUserMinutes = new Map<
    string,
    { userName: string; minutes: number }
  >();
  const weeklyByDayMinutes = new Map(
    dateKeysBetween(options.weekFrom, options.weekTo).map((date) => [date, 0])
  );

  let weeklyTotalMinutes = 0;
  let monthlyTotalMinutes = 0;

  assignments.forEach((assignment) => {
    const paidMinutes = calculatePaidMinutes(assignment);

    if (
      assignment.date >= options.weekFrom &&
      assignment.date <= options.weekTo
    ) {
      weeklyTotalMinutes += paidMinutes;
      weeklyByDayMinutes.set(
        assignment.date,
        (weeklyByDayMinutes.get(assignment.date) || 0) + paidMinutes
      );

      const previous = weeklyByUserMinutes.get(assignment.userId);
      if (previous) {
        previous.minutes += paidMinutes;
      } else {
        weeklyByUserMinutes.set(assignment.userId, {
          userName: assignment.userName,
          minutes: paidMinutes,
        });
      }
    }

    if (
      assignment.date >= options.monthFrom &&
      assignment.date <= options.monthTo
    ) {
      monthlyTotalMinutes += paidMinutes;
      const previous = monthlyByUserMinutes.get(assignment.userId);
      if (previous) {
        previous.minutes += paidMinutes;
      } else {
        monthlyByUserMinutes.set(assignment.userId, {
          userName: assignment.userName,
          minutes: paidMinutes,
        });
      }
    }
  });

  return {
    summary: {
      weeklyTotalHours: toOneDecimalHours(weeklyTotalMinutes),
      monthlyTotalHours: toOneDecimalHours(monthlyTotalMinutes),
    },
    weeklyByUser: toUserHours(weeklyByUserMinutes),
    monthlyByUser: toUserHours(monthlyByUserMinutes),
    weeklyByDay: Array.from(weeklyByDayMinutes.entries()).map(
      ([date, minutes]) => ({
        date,
        hours: toOneDecimalHours(minutes),
      })
    ),
  };
}
