import type { User } from "@supabase/supabase-js";

import {
  defaultLocale,
  isValidLocale,
  type Locale,
} from "@/lib/i18n";
import { UserRole } from "@/types/auth";

const NEW_OAUTH_USER_WINDOW_MS = 2 * 60 * 1000;

type AuthUser = Pick<
  User,
  | "app_metadata"
  | "created_at"
  | "email"
  | "identities"
  | "last_sign_in_at"
  | "user_metadata"
>;

function isUserRole(value: unknown): value is UserRole {
  return Object.values(UserRole).includes(value as UserRole);
}

export function resolveAuthUserRole(user: AuthUser): UserRole {
  const appRole = user.app_metadata?.role;
  if (isUserRole(appRole)) {
    return appRole;
  }

  const legacyUserRole = user.user_metadata?.role;
  if (isUserRole(legacyUserRole)) {
    return legacyUserRole;
  }

  return UserRole.PART_TIMER;
}

export function resolveAuthUserName(user: AuthUser): string {
  const candidates = [
    user.user_metadata?.name,
    user.user_metadata?.full_name,
    user.user_metadata?.preferred_username,
  ];

  const name = candidates.find(
    (candidate): candidate is string =>
      typeof candidate === "string" && candidate.trim().length > 0
  );

  return name?.trim() || user.email?.split("@")[0] || "";
}

export function resolveOAuthLocale(value: string | null): Locale {
  return value && isValidLocale(value) ? value : defaultLocale;
}

export function resolveOAuthNextPath(
  locale: Locale,
  requestedPath: string | null
): string {
  const fallback = `/${locale}/dashboard`;
  if (
    !requestedPath ||
    !requestedPath.startsWith("/") ||
    requestedPath.startsWith("//") ||
    requestedPath.includes("\\")
  ) {
    return fallback;
  }

  try {
    const baseUrl = new URL("https://workeasy.local");
    const requestedUrl = new URL(requestedPath, baseUrl);
    if (requestedUrl.origin !== baseUrl.origin) {
      return fallback;
    }

    const localeSegment = requestedUrl.pathname.split("/")[1];
    if (localeSegment && isValidLocale(localeSegment)) {
      if (
        localeSegment !== locale ||
        requestedUrl.pathname.replace(/\/$/, "") === `/${locale}`
      ) {
        return fallback;
      }

      return `${requestedUrl.pathname}${requestedUrl.search}${requestedUrl.hash}`;
    }

    if (requestedUrl.pathname === "/") return fallback;
    return `/${locale}${requestedUrl.pathname}${requestedUrl.search}${requestedUrl.hash}`;
  } catch {
    return fallback;
  }
}

export function isGoogleOAuthUser(user: AuthUser): boolean {
  const providers = Array.isArray(user.app_metadata?.providers)
    ? user.app_metadata.providers
    : [];

  return (
    user.app_metadata?.provider === "google" ||
    providers.includes("google") ||
    user.identities?.some((identity) => identity.provider === "google") === true
  );
}

export function isNewGoogleOAuthUser(
  user: AuthUser,
  now = Date.now()
): boolean {
  if (!isGoogleOAuthUser(user)) {
    return false;
  }

  if (
    isUserRole(user.app_metadata?.role) ||
    isUserRole(user.user_metadata?.role)
  ) {
    return false;
  }

  const createdAt = Date.parse(user.created_at);
  const lastSignInAt = Date.parse(user.last_sign_in_at || "");
  if (!Number.isFinite(createdAt) || !Number.isFinite(lastSignInAt)) {
    return false;
  }

  const age = now - createdAt;
  const creationToSignIn = Math.abs(lastSignInAt - createdAt);

  return (
    age >= -5_000 &&
    age <= NEW_OAUTH_USER_WINDOW_MS &&
    creationToSignIn <= NEW_OAUTH_USER_WINDOW_MS
  );
}
