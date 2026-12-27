"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { useStore } from "@/contexts/store-context";
import { usePermissions, useAdminAccess } from "@/hooks/use-permissions";
import { MasterOnly } from "@/components/auth/permission-guard";
import { UserRole } from "@/types/auth";
import { ResponsiveHeader } from "@/components/layout/responsive-header";
import { OperationsDashboard } from "@/components/dashboard/operations-dashboard";
import { EmployeeScheduleHome } from "@/components/schedule/employee-schedule";
import { EmployeeNavigation } from "@/components/schedule/employee-navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BarChart3,
  Calendar,
  Clock3,
  Loader2,
  MessageSquare,
  Settings,
  ShieldCheck,
  Store,
  UserPlus,
} from "lucide-react";
import { t, type Locale } from "@/lib/i18n";
import { defaultLocale } from "@/lib/i18n-config";
import { hasManagedAttendanceStore } from "@/lib/attendance/analytics";

type DashboardNavItem = {
  key: string;
  label: string;
  icon: typeof Calendar;
  onClick: () => void;
  disabled?: boolean;
};

type DashboardNavGroup = {
  key: string;
  label: string;
  items: DashboardNavItem[];
};

export default function DashboardPage() {
  const { locale } = useParams();
  const { user, loading, signOut } = useAuth();
  const {
    currentStore,
    accessibleStores,
    isLoading: storesLoading,
  } = useStore();
  const router = useRouter();
  const currentLocale = (locale as Locale) || defaultLocale;
  const [showNoStoreModal, setShowNoStoreModal] = useState(false);

  const { userRole } = usePermissions();
  const {
    canManageStore,
    canManageUsers,
    canViewAnalytics,
    isManager,
  } = useAdminAccess();

  useEffect(() => {
    if (!loading && user) {
      const refreshStores = async () => {
        try {
          const response = await fetch("/api/stores?mine=1", {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          });

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              console.log("Dashboard: 매장 목록 새로고침 완료", {
                storesCount: result.data?.length || 0,
              });
            }
          }
        } catch (error) {
          console.error("Dashboard: 매장 목록 새로고침 실패", error);
        }
      };

      refreshStores();
    }
  }, [loading, user]);

  useEffect(() => {
    if (process.env.NODE_ENV === "development" && !loading) {
      console.log("Dashboard: 렌더링", {
        user: user?.email || "없음",
        currentStore: currentStore?.name || "없음",
        accessibleStores: accessibleStores.length,
      });
    }
  }, [loading, user, currentStore, accessibleStores]);

  useEffect(() => {
    if (
      !loading &&
      !storesLoading &&
      user &&
      userRole === "MASTER" &&
      accessibleStores.length === 0
    ) {
      console.log("Dashboard: 마스터 사용자 스토어 없음, 모달 표시");
      setShowNoStoreModal(true);
    } else {
      setShowNoStoreModal(false);
    }
  }, [loading, storesLoading, user, userRole, accessibleStores.length]);

  const handleGoToStoreCreate = () => {
    setShowNoStoreModal(false);
    router.push(`/${locale}/stores/create`);
  };

  useEffect(() => {
    if (!loading && !user) {
      if (process.env.NODE_ENV === "development") {
        console.log(
          "Dashboard: 인증되지 않은 사용자, 로그인 페이지로 리다이렉트"
        );
      }
      router.push(`/${locale}/login`);
    }
  }, [loading, user, router, locale]);

  const navigationGroups = useMemo(() => {
    const currentStoreItems: DashboardNavItem[] = [
      {
        key: "schedule",
        label: t("dashboard.schedule", currentLocale),
        icon: Calendar,
        onClick: () => router.push(`/${locale}/schedule`),
      },
      {
        key: "attendance",
        label: t("attendance.title", currentLocale),
        icon: Clock3,
        onClick: () => router.push(`/${locale}/attendance`),
        disabled: !currentStore,
      },
      {
        key: "shiftRequests",
        label: t("dashboard.shiftRequests", currentLocale),
        icon: MessageSquare,
        onClick: () => router.push(`/${locale}/shifts`),
        disabled: true,
      },
    ];

    if (canManageUsers || isManager) {
      currentStoreItems.push({
        key: "users",
        label: t("dashboard.userManagement", currentLocale),
        icon: UserPlus,
        onClick: () => router.push(`/${locale}/stores/${currentStore?.id}/users`),
        disabled: !currentStore,
      });
    }

    currentStoreItems.push({
      key: "analytics",
      label: t("dashboard.analytics", currentLocale),
      icon: BarChart3,
      onClick: () => router.push(`/${locale}/dashboard/analytics`),
      disabled: !(canViewAnalytics || isManager || hasManagedAttendanceStore(accessibleStores, user?.id)),
    });

    if (canManageStore && currentStore) {
      currentStoreItems.push({
        key: "currentStoreSettings",
        label: t("dashboard.storeSettings", currentLocale),
        icon: Settings,
        onClick: () =>
          router.push(
            `/${locale}/stores/${currentStore.id}/edit?from=dashboard`
          ),
      });
    }

    const organizationItems: DashboardNavItem[] = [];

    if (userRole === "MASTER") {
      organizationItems.push({
        key: "stores",
        label: t("dashboard.storeManagement", currentLocale),
        icon: Store,
        onClick: () => router.push(`/${locale}/stores`),
      });
    }

    if (user?.platform_admin_role) {
      organizationItems.push({
        key: "systemAdmin",
        label: t("dashboard.systemAdmin", currentLocale),
        icon: ShieldCheck,
        onClick: () => router.push(`/${locale}/admin`),
      });
    }

    const groups: DashboardNavGroup[] = [
      {
        key: "currentStore",
        label: t("dashboard.navigation.currentStore", currentLocale, {
          storeName:
            currentStore?.name ||
            t("schedule.noStoreSelected", currentLocale),
        }),
        items: currentStoreItems,
      },
    ];

    if (organizationItems.length > 0) {
      groups.push({
        key: "organization",
        label: t("dashboard.navigation.organization", currentLocale),
        items: organizationItems,
      });
    }

    groups.push({
      key: "personal",
      label: t("dashboard.navigation.personal", currentLocale),
      items: [
        {
          key: "account",
          label: t("dashboard.settings", currentLocale),
          icon: Settings,
          onClick: () => router.push(`/${locale}/profile`),
        },
      ],
    });

    return groups;
  }, [
    accessibleStores,
    canManageStore,
    canManageUsers,
    canViewAnalytics,
    currentLocale,
    currentStore,
    isManager,
    locale,
    router,
    user,
    userRole,
  ]);

  const handleSignOut = async () => {
    await signOut();
    router.push(`/${locale}/login`);
  };

  if (loading || storesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-lg font-medium text-gray-700">
            {t("dashboard.loading", currentLocale)}
          </p>
          <p className="text-sm text-gray-500 mt-2">
            {t("dashboard.wait", currentLocale)}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ResponsiveHeader
        userEmail={user?.email}
        currentStoreRole={userRole as UserRole}
        locale={locale as string}
        onLogout={handleSignOut}
      />

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-6">
        <div className="mb-8">
          <h2 className="mb-2 min-w-0 text-2xl font-bold text-gray-900 [overflow-wrap:anywhere]">
            {t("dashboard.welcome", currentLocale, { name: user.email })}
          </h2>
          {currentStore && (
            <p className="text-gray-600">
              {t("dashboard.currentStore", currentLocale, {
                storeName: currentStore.name,
                role: t(
                  `store.role.${(
                    currentStore.user_role || "master"
                  ).toLowerCase()}`,
                  currentLocale
                ),
              })}
            </p>
          )}
        </div>

        {(user as any).user_metadata?.is_invited_user &&
          (user as any).user_metadata?.needs_password_change && (
            <Card className="mb-6 border-orange-200 bg-orange-50">
              <CardContent className="pt-6">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                      <Settings className="h-4 w-4 text-orange-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-orange-900">
                      {t("dashboard.passwordChangeRequired", currentLocale)}
                    </h3>
                    <p className="text-sm text-orange-700 mt-1">
                      {t("dashboard.passwordChangeDescription", currentLocale)}
                    </p>
                    <div className="mt-3">
                      <Button
                        size="sm"
                        onClick={() => router.push(`/${locale}/profile`)}
                        className="bg-orange-600 hover:bg-orange-700"
                      >
                        {t("dashboard.passwordChangeButton", currentLocale)}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

        {accessibleStores.length === 0 && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="text-center">
                <Store className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {t("dashboard.noStores", currentLocale)}
                </h3>
                <p className="text-gray-600 mb-4">
                  {t("dashboard.noStoresDescription", currentLocale)}
                </p>
                <MasterOnly>
                  <Button onClick={() => router.push(`/${locale}/stores/create`)}>
                    <Store className="h-4 w-4 mr-2" />
                    {t("store.createFirst", currentLocale)}
                  </Button>
                </MasterOnly>
              </div>
            </CardContent>
          </Card>
        )}

        {accessibleStores.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden space-y-4 lg:block">
            <Card>
              <CardHeader>
                <CardTitle>{t("dashboard.quickActions", currentLocale)}</CardTitle>
                <CardDescription>
                  {t("dashboard.overview.quickActionsDescription", currentLocale)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <nav
                  aria-label={t("dashboard.quickActions", currentLocale)}
                  className="space-y-5"
                >
                  {navigationGroups.map((group, groupIndex) => (
                    <div
                      key={group.key}
                      className={groupIndex === 0 ? "" : "border-t pt-5"}
                    >
                      <h3 className="text-xs font-semibold leading-5 text-muted-foreground">
                        {group.label}
                      </h3>
                      <div className="mt-2 space-y-2">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Button
                              key={item.key}
                              variant="outline"
                              className="min-h-11 w-full justify-start whitespace-normal px-3 text-left leading-5"
                              onClick={item.onClick}
                              disabled={item.disabled}
                            >
                              <Icon
                                className="mr-2 h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                              {item.label}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </nav>
              </CardContent>
            </Card>
          </aside>

          <section className="min-w-0">
            <EmployeeScheduleHome locale={currentLocale} />
            <OperationsDashboard
              locale={currentLocale}
              storeId={currentStore?.id}
              storeName={currentStore?.name}
            />

            <Card className="mt-6 lg:hidden">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">
                  {t("dashboard.quickActions", currentLocale)}
                </CardTitle>
                <CardDescription>
                  {t("dashboard.overview.quickActionsDescription", currentLocale)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <nav
                  aria-label={t("dashboard.quickActions", currentLocale)}
                  className="space-y-5"
                >
                  {navigationGroups.map((group, groupIndex) => (
                    <div
                      key={group.key}
                      className={groupIndex === 0 ? "" : "border-t pt-5"}
                    >
                      <h3 className="text-xs font-semibold leading-5 text-muted-foreground">
                        {group.label}
                      </h3>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Button
                              key={item.key}
                              variant="outline"
                              className="min-h-11 min-w-0 justify-start whitespace-normal px-3 text-left text-sm leading-5"
                              onClick={item.onClick}
                              disabled={item.disabled}
                            >
                              <Icon
                                className="mr-2 h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                              {item.label}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </nav>
              </CardContent>
            </Card>
          </section>
          </div>
        )}
      </main>
      <EmployeeNavigation locale={currentLocale} current="dashboard" />

      <Dialog open={showNoStoreModal} onOpenChange={setShowNoStoreModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("dashboard.noStoresModal.title", currentLocale)}
            </DialogTitle>
            <DialogDescription>
              {t("dashboard.noStoresModal.description", currentLocale)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              {t("dashboard.noStoresModal.message", currentLocale)}
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowNoStoreModal(false)}
            >
              {t("common.cancel", currentLocale)}
            </Button>
            <Button onClick={handleGoToStoreCreate}>
              <Store className="h-4 w-4 mr-2" />
              {t("dashboard.noStoresModal.goToCreate", currentLocale)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
