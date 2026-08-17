# Google OAuth setup

The application code uses Supabase Auth's PKCE flow. Google credentials stay in
Google Cloud and Supabase; they must not be added to browser or Vercel
environment variables.

## 1. Google Auth Platform

Create a **Web application** OAuth client and configure:

- Authorized JavaScript origins
  - `http://localhost:3001`
  - `https://easy-work.narulabs.ca`
- Authorized redirect URI
  - `https://<supabase-project-ref>.supabase.co/auth/v1/callback`
- Required scopes
  - `openid`
  - `.../auth/userinfo.email`
  - `.../auth/userinfo.profile`

Configure the app audience and consent-screen branding before production use.
If the audience is in testing mode, add every account that should be able to
test Google authentication.

## 2. Supabase Auth

In **Authentication → Providers → Google**:

1. Enable Google.
2. Add the Google OAuth client ID and client secret.

In **Authentication → URL Configuration**:

- Site URL: `https://easy-work.narulabs.ca`
- Redirect URLs:
  - `http://localhost:3001/api/auth/callback`
  - `https://easy-work.narulabs.ca/api/auth/callback`

## 3. Verification

Verify both flows in every supported locale:

1. Create a new account from the sign-up page with Google.
2. Confirm that the new user reaches the dashboard and can create a first store.
3. Sign out and sign in again with the same Google account.
4. Confirm that an existing invited employee keeps their assigned store role
   when they use a linked Google identity.

The app checks the provider's public Supabase settings before redirecting. If
Google is not enabled, it returns the user to the originating form with a
localized error instead of exposing Supabase's raw provider error.
