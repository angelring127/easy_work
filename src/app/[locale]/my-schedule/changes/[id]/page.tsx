import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ScheduleChangeTimes } from "@/components/schedule/schedule-change-times";
import { MarkScheduleChangeRead } from "@/components/schedule/mark-schedule-change-read";
import { Button } from "@/components/ui/button";
import { isValidLocale, t } from "@/lib/i18n";
import { employeeScheduleDate, type EmployeeScheduleChange } from "@/lib/schedule/employee-schedule";
import { createClient } from "@/lib/supabase/server";

export default async function ScheduleChangePage({ params }: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isValidLocale(locale) || !z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${locale}/login?redirectTo=${encodeURIComponent(`/my-schedule/changes/${id}`)}`);
  const { data, error } = await supabase.rpc("employee_schedule_change_detail", { p_id: id });
  const change = error || !data ? null : data as unknown as EmployeeScheduleChange;

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-6 sm:px-6">
      <Link href={`/${locale}/dashboard`} className="inline-flex min-h-11 items-center text-xl font-bold tracking-tight">Workeasy</Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("mySchedule.change", locale)}</h1>
        {change && <p className="mt-1 text-sm text-muted-foreground">
          {change.store_name} · {employeeScheduleDate(change.work_date, locale, { month: "long", day: "numeric", weekday: "long" })}
        </p>}
      </div>
      {change ? (
        <>
          <ScheduleChangeTimes change={change} locale={locale} />
          {!change.read_at && <MarkScheduleChangeRead id={change.id} />}
        </>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          {t(error ? "mySchedule.error.unavailable" : "schedulePush.changeUnavailable", locale)}
        </p>
      )}
      <Button asChild className="w-full">
        <Link href={change?.can_open
          ? `/${locale}/my-schedule?date=${change.work_date}&shift=${change.assignment_id}`
          : `/${locale}/my-schedule`}>
          {t(change?.can_open ? "mySchedule.viewUpdated" : "mySchedule.title", locale)}
        </Link>
      </Button>
    </main>
  );
}
