import assert from "node:assert/strict";
import test from "node:test";

import type { User } from "@supabase/supabase-js";

import {
  isNewGoogleOAuthUser,
  resolveAuthUserName,
  resolveAuthUserRole,
  resolveOAuthNextPath,
} from "./oauth";
import { UserRole } from "@/types/auth";

function createAuthUser(overrides: Partial<User> = {}): User {
  const now = new Date("2026-08-16T12:00:00.000Z").toISOString();

  return {
    id: "00000000-0000-0000-0000-000000000001",
    app_metadata: { provider: "google", providers: ["google"] },
    user_metadata: { full_name: "Google User" },
    aud: "authenticated",
    confirmation_sent_at: undefined,
    recovery_sent_at: undefined,
    email_change_sent_at: undefined,
    new_email: undefined,
    new_phone: undefined,
    invited_at: undefined,
    action_link: undefined,
    email: "google@example.com",
    phone: undefined,
    created_at: now,
    confirmed_at: now,
    email_confirmed_at: now,
    phone_confirmed_at: undefined,
    last_sign_in_at: now,
    role: "authenticated",
    updated_at: now,
    identities: [],
    is_anonymous: false,
    ...overrides,
  };
}

test("resolveOAuthNextPath localizes relative paths and rejects unsafe redirects", () => {
  assert.equal(resolveOAuthNextPath("ko", "/dashboard"), "/ko/dashboard");
  assert.equal(
    resolveOAuthNextPath("en", "/en/stores?mine=1"),
    "/en/stores?mine=1"
  );
  assert.equal(resolveOAuthNextPath("en", "/ko/dashboard"), "/en/dashboard");
  assert.equal(resolveOAuthNextPath("ja", "https://evil.test"), "/ja/dashboard");
  assert.equal(resolveOAuthNextPath("ja", "//evil.test"), "/ja/dashboard");
  assert.equal(resolveOAuthNextPath("ko", "/\\evil.test"), "/ko/dashboard");
  assert.equal(resolveOAuthNextPath("ja", "/invites/setup-password/abc"), "/ja/invites/setup-password/abc");
  assert.equal(resolveOAuthNextPath("en", "/invites/setup-password?token=abc"), "/en/invites/setup-password?token=abc");
});

test("login returns to the dashboard from localized landing page links", () => {
  assert.equal(resolveOAuthNextPath("ko", "/"), "/ko/dashboard");
  assert.equal(resolveOAuthNextPath("ko", "/ko"), "/ko/dashboard");
  assert.equal(resolveOAuthNextPath("ja", "/ja/?ref=home"), "/ja/dashboard");
  assert.equal(resolveOAuthNextPath("en", "/en/attendance?view=mine"), "/en/attendance?view=mine");
});

test("isNewGoogleOAuthUser only accepts newly created unassigned Google users", () => {
  const now = Date.parse("2026-08-16T12:00:30.000Z");
  assert.equal(isNewGoogleOAuthUser(createAuthUser(), now), true);

  assert.equal(
    isNewGoogleOAuthUser(
      createAuthUser({
        created_at: "2026-08-15T12:00:00.000Z",
        last_sign_in_at: "2026-08-16T12:00:00.000Z",
      }),
      now
    ),
    false
  );

  assert.equal(
    isNewGoogleOAuthUser(
      createAuthUser({ user_metadata: { role: UserRole.PART_TIMER } }),
      now
    ),
    false
  );

  assert.equal(
    isNewGoogleOAuthUser(
      createAuthUser({
        app_metadata: { provider: "email", providers: ["email"] },
      }),
      now
    ),
    false
  );
});

test("auth profile helpers prefer server-controlled roles and Google names", () => {
  const user = createAuthUser({
    app_metadata: { role: UserRole.MASTER },
    user_metadata: {
      role: UserRole.PART_TIMER,
      full_name: "  Maya Google  ",
    },
  });

  assert.equal(resolveAuthUserRole(user), UserRole.MASTER);
  assert.equal(resolveAuthUserName(user), "Maya Google");
});
