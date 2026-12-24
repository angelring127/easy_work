"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { StoreSwitcher } from "@/components/ui/store-switcher";
import { RoleBadge } from "@/components/auth/role-badge";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";
import { AttendanceButton } from "./attendance-button";
import { LogOut, User } from "lucide-react";
import { UserRole } from "@/types/auth";

interface ResponsiveHeaderProps {
  userEmail?: string;
  currentStoreRole?: UserRole;
  locale: string;
  onLogout: () => void;
}

export function ResponsiveHeader({
  userEmail,
  currentStoreRole,
  locale,
  onLogout,
}: ResponsiveHeaderProps) {
  return (
    <header className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-3 md:py-5">
          {/* Logo + Mobile Nav */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <MobileNav
              userEmail={userEmail}
              currentStoreRole={currentStoreRole}
              locale={locale}
              onLogout={onLogout}
            />
            <h1 className="shrink-0 text-lg font-bold text-gray-900 md:text-2xl">
              <Link
                href={`/${locale}/dashboard`}
                className="rounded-sm transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                Workeasy
              </Link>
            </h1>
            <AttendanceButton locale={locale} />
          </div>

          {/* Desktop Navigation (hidden on mobile) */}
          <div className="hidden shrink-0 items-center gap-3 xl:flex">
            <LanguageSwitcher />
            <StoreSwitcher />
            {userEmail && (
              <>
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4" />
                  <span className="max-w-40 truncate text-sm" title={userEmail}>{userEmail}</span>
                </div>
                {currentStoreRole && <RoleBadge role={currentStoreRole} />}
              </>
            )}
            <Button variant="outline" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
