"use client";

import { useSearchParams } from "next/navigation";

import { t, type Locale } from "@/lib/i18n";

export function OAuthErrorNotice({ locale }: { locale: Locale }) {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("oauthError");
  if (!errorCode) {
    return null;
  }

  const descriptionKey =
    errorCode === "account_setup"
      ? "auth.oauth.error.accountSetup"
      : errorCode === "callback"
        ? "auth.oauth.error.callback"
        : "auth.oauth.error.start";

  return (
    <div
      className="rounded-md border border-destructive/30 bg-destructive/10 p-4"
      role="alert"
    >
      <p className="text-sm font-medium text-destructive">
        {t("auth.oauth.error.title", locale)}
      </p>
      <p className="mt-1 text-sm text-destructive/90">
        {t(descriptionKey, locale)}
      </p>
    </div>
  );
}
