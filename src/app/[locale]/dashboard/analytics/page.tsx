"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BarChart3, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveHeader } from "@/components/layout/responsive-header";
import { useAuth } from "@/contexts/auth-context";
import { useStore } from "@/contexts/store-context";
import { useAdminAccess } from "@/hooks/use-permissions";
import { WorkHoursAnalyticsPanel } from "@/components/dashboard/work-hours-analytics-panel";
import { AttendanceAnalyticsPanel } from "@/components/attendance/attendance-analytics-panel";
import { t, type Locale } from "@/lib/i18n";
import { UserRole } from "@/types/auth";
import { hasManagedAttendanceStore } from "@/lib/attendance/analytics";

export default function AnalyticsPage() {
  const { locale } = useParams();
  const currentLocale = locale as Locale;
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { currentStore, accessibleStores } = useStore();
  const { canViewAnalytics, isManager } = useAdminAccess();

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <>
      <ResponsiveHeader
        userEmail={user?.email}
        currentStoreRole={user?.role as UserRole | undefined}
        locale={locale as string}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/${locale}/dashboard`)}
            className="min-h-11 whitespace-nowrap px-0 hover:bg-transparent"
          >
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("common.back", currentLocale)}
          </Button>

          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-6 w-6 text-blue-600" aria-hidden="true" />
                <h1 className="min-w-0 text-3xl font-bold tracking-tight [overflow-wrap:anywhere]">
                  {t("analytics.title", currentLocale)}
                </h1>
              </div>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                {t("analytics.subtitle", currentLocale)}
              </p>
            </div>
            <div className="inline-flex min-w-0 items-center gap-2 self-start rounded-md border bg-card px-3 py-2 text-sm sm:self-auto">
              <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate font-medium">
                {currentStore?.name ||
                  t("schedule.noStoreSelected", currentLocale)}
              </span>
            </div>
          </div>
        </div>

        <WorkHoursAnalyticsPanel
          locale={currentLocale}
          storeId={currentStore?.id}
          storeName={currentStore?.name}
          hasAnalyticsAccess={canViewAnalytics || isManager}
          showHeader={false}
        />
        {currentStore && user && (canViewAnalytics || isManager || hasManagedAttendanceStore(accessibleStores, user.id)) ? <AttendanceAnalyticsPanel key={`${user.id}:${currentStore.id}`} timezone={currentStore.timezone} locale={currentLocale} /> : null}
      </main>
    </>
  );
}
