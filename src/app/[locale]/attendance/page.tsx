"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Clock3 } from "lucide-react";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveHeader } from "@/components/layout/responsive-header";
import { AttendanceWorkspace } from "@/components/attendance/attendance-workspace";
import { EmployeeNavigation } from "@/components/schedule/employee-navigation";
import { a } from "@/components/attendance/attendance-shared";
import { useAuth } from "@/contexts/auth-context";
import { useStore } from "@/contexts/store-context";
import { t, type Locale } from "@/lib/i18n";
import type { UserRole } from "@/types/auth";

function AttendancePageContent() {
  const { locale } = useParams<{ locale: Locale }>();
  const router = useRouter();
  const params = useSearchParams();
  const { user, signOut, loading } = useAuth();
  const { currentStore, isLoading } = useStore();
  const mode = params.get("view") === "mine" ? "mine" : "manager";

  function changeMode(nextMode: "mine" | "manager") {
    const query = new URLSearchParams(params.toString());
    if (nextMode === "mine") query.set("view", "mine");
    else query.delete("view");
    const path = `/${locale}/attendance`;
    const search = query.toString();
    router.replace(search ? `${path}?${search}` : path, { scroll: false });
  }

  return (
    <>
      <ResponsiveHeader
        userEmail={user?.email}
        currentStoreRole={user?.role as UserRole | undefined}
        locale={locale}
        onLogout={signOut}
      />
      <main className="mx-auto max-w-[1440px] space-y-5 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/${locale}/dashboard`)}
          className="px-0"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("common.back", locale)}
        </Button>
        <header className="space-y-2">
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <Clock3 className="h-7 w-7 text-blue-600" />
            {a("title", locale)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {a("subtitle", locale)}
          </p>
        </header>
        {loading || isLoading ? (
          <p className="text-sm text-muted-foreground">
            {t("common.loading", locale)}
          </p>
        ) : currentStore && user ? (
          <AttendanceWorkspace
            key={`${user.id}:${currentStore.id}`}
            storeId={currentStore.id}
            timezone={currentStore.timezone}
            locale={locale}
            mode={mode}
            onModeChange={changeMode}
            initialAssignment={params.get("assignment") ?? undefined}
            initialDate={params.get("date") ?? undefined}
          />
        ) : (
          <p className="rounded-md border bg-card p-6 text-sm text-muted-foreground">
            {a("selectStore", locale)}
          </p>
        )}
      </main>
      {user && mode === "mine" && <EmployeeNavigation locale={locale} current="attendance" />}
    </>
  );
}

export default function AttendancePage() {
  return (
    <Suspense>
      <AttendancePageContent />
    </Suspense>
  );
}
