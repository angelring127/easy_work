# Logout loading fix

## Purpose

Prevent localized login pages from remaining on the loading screen after a user
logs out from schedule or analytics pages.

## Scope

- Route schedule and analytics logout actions through `AuthContext.signOut`.
- Keep the existing server logout, in-memory auth reset, and locale-aware hard
  redirect owned by the shared auth context.
- Add a source contract test that prevents protected pages from bypassing the
  shared logout flow again.

## Exclusions

- Do not change Supabase session scope or the logout API behavior.
- Do not change login, OAuth callback, or authorization rules.
- Do not alter unrelated navigation or loading UI.

## Scenarios

1. Logging out from the schedule page clears the shared user state and lands on
   the matching locale login form.
2. Logging out from the analytics page follows the same flow.
3. Neither page calls `/api/auth/logout` directly or performs a competing
   client-side login navigation.

## Completion criteria

- Schedule and analytics use the `signOut` function returned by `useAuth`.
- The affected pages contain no direct `/api/auth/logout` fetch.
- Logout contract test, lint, and production build pass.
- A browser logout from schedule reaches the login form without a persistent
  loading screen when authenticated test state is available.

## Test method

- `npx tsx --test src/lib/auth/logout-flow.test.ts`
- `npm run lint`
- `npm run build`
- Browser verification on `http://localhost:3001/ko/schedule` when an authenticated
  session is available.
