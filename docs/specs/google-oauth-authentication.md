# Google OAuth authentication SPEC

## Purpose

Allow Workeasy users to create an account and sign in with Google through the
existing Supabase Auth and localized Next.js application.

## Scope

- Add Google actions to the standard login and sign-up forms for Korean,
  English, and Japanese.
- Use Supabase Auth's server-side PKCE flow and exchange the callback code into
  the existing cookie session.
- Return users to the requested localized application path.
- Initialize a newly created self-service Google account as `MASTER` using
  server-controlled auth metadata.
- Preserve the existing role for an already existing or invited user who signs
  in with a linked Google identity.
- Show a localized error on the originating form when Google is unavailable or
  the callback/account setup fails.
- Document the Google Cloud and Supabase dashboard configuration.

## Exclusions

- Google One Tap and automatic sign-in.
- Google login on the platform-admin login page.
- Account identity linking or unlinking UI.
- Changes to invitation acceptance, password reset, or email confirmation.
- Creating Google Cloud credentials without an explicit console owner choice.

## User scenarios

1. A new user chooses Google on sign-up, completes consent, receives a Workeasy
   session and lands on the localized dashboard as a store owner (`MASTER`).
2. An existing user chooses Google on login and returns to the originally
   requested localized page.
3. An invited employee using an existing linked Google identity keeps their
   assigned role and is not promoted.
4. If Google is disabled in Supabase, the user returns to the same form with a
   localized error instead of seeing Supabase's raw error response.

## Completion criteria

- Login and sign-up expose accessible Google buttons in all three locales.
- OAuth initiation and callback routes compile in the production build.
- Callback redirects reject absolute, protocol-relative, backslash, and
  cross-locale destinations.
- Only a newly created Google user without an assigned role can receive the
  initial `MASTER` app metadata.
- Existing email/password sign-in still reaches the dashboard.
- The layout has no horizontal overflow at 375px.
- Lint, production build, and focused OAuth tests pass.
- External Google/Supabase setup requirements are documented and the remaining
  provider-disabled blocker is reported.

## Edge cases

- Missing or invalid locale falls back to the application default.
- Missing callback code and provider mismatch return to a localized form.
- Failure to write server-controlled role metadata signs the partial session
  out and returns an account-setup error.
- A Google account created before the current flow is not treated as new based
  only on a missing role.

## Test method

- `npx tsx --test src/lib/auth/oauth.test.ts`
- `npm run lint`
- `npm run build`
- Browser checks on `/en/login`, `/en/signup`, and `/en/sample` at 1440px and
  375px.
- Confirm provider-disabled behavior returns to the originating form.
- After external provider setup, complete one new-user and one existing-user
  Google consent flow in a disposable test account.
