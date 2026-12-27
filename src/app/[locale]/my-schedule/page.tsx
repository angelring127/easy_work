"use client";

import { Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { usePermissions } from "@/hooks/use-permissions";
import { ResponsiveHeader } from "@/components/layout/responsive-header";
import { EmployeeNavigation } from "@/components/schedule/employee-navigation";
import { SchedulePushSettings } from "@/components/schedule/schedule-push-settings";
import { EmployeeScheduleWeek } from "@/components/schedule/employee-schedule";
import { employeeWeek } from "@/lib/schedule/employee-schedule";
import { t, type Locale } from "@/lib/i18n";

function EmployeeSchedulePageContent() {
  const { locale } = useParams<{ locale: Locale }>();
  const { user, loading, signOut } = useAuth();
  const { userRole } = usePermissions();
  const router = useRouter();
  const params = useSearchParams();
  const week = employeeWeek(params.get("date"));

  return (
    <>
      <ResponsiveHeader userEmail={user?.email} currentStoreRole={userRole ?? undefined} locale={locale} onLogout={signOut} />
      <main className="mx-auto max-w-2xl space-y-5 px-4 pt-6 pb-24 sm:px-6 lg:pb-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("mySchedule.title", locale)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("mySchedule.allStores", locale)}</p>
        </div>
        {loading && <p role="status" className="text-sm text-muted-foreground">{t("common.loading", locale)}</p>}
        {user && <SchedulePushSettings locale={locale} />}
        {user && (
          <EmployeeScheduleWeek
            locale={locale}
            week={week}
            selectedShift={params.get("shift")}
            onWeekChange={(next) => router.push(`/${locale}/my-schedule?date=${next}`, { scroll: false })}
          />
        )}
      </main>
      {user && <EmployeeNavigation locale={locale} current="my-schedule" />}
    </>
  );
}

export default function EmployeeSchedulePage() {
  return <Suspense><EmployeeSchedulePageContent /></Suspense>;
}
