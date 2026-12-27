import { t, type Locale } from "@/lib/i18n";
import { employeeShiftTime, type EmployeeScheduleChange } from "@/lib/schedule/employee-schedule";

export function ScheduleChangeTimes({ change, locale }: { change: EmployeeScheduleChange; locale: Locale }) {
  return (
    <dl className="grid grid-cols-2 gap-2 tabular-nums">
      <div className="min-w-0 rounded-lg bg-muted p-3">
        <dt className="text-xs text-muted-foreground">{t("mySchedule.before", locale)}</dt>
        <dd className="mt-1 break-words text-sm font-bold sm:text-lg">{employeeShiftTime(change.previous_start, change.previous_end)}</dd>
      </div>
      <div className="min-w-0 rounded-lg bg-blue-50 p-3 text-blue-900">
        <dt className="text-xs">{t("mySchedule.after", locale)}</dt>
        <dd className="mt-1 break-words text-sm font-bold sm:text-lg">{employeeShiftTime(change.new_start, change.new_end)}</dd>
      </div>
    </dl>
  );
}
