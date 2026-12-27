# Workeasy schedule change push

Employees enable notifications in **My schedule** on each device. On iPhone, use the Workeasy Home Screen web app with iOS 16.4 or later. On Android, Chrome can subscribe directly. The lock screen shows a generic shift update. Opening it takes the employee to the saved before and after times, with a sign-in prompt if the session expired. Signing out invalidates subscriptions bound to revoked Supabase sessions.

## Deployment

1. Apply the `schedule_web_push` migration to the same Supabase database as the app. It adds device subscriptions, a queue for new confirmed shift changes, and an employee-only alert detail function.
2. Generate a persistent VAPID key pair with `npx --no-install web-push generate-vapid-keys`. Set `SCHEDULE_PUSH_APP_ORIGIN` to the canonical HTTPS origin. Set `SCHEDULE_PUSH_PUBLIC_KEY`, `SCHEDULE_PUSH_PRIVATE_KEY`, `SCHEDULE_PUSH_SUBJECT` (a real `mailto:` address), and a separate randomly generated `SCHEDULE_PUSH_CRON_SECRET` of at least 32 characters in the app's server environment. Keep the same VAPID pair between ordinary deployments so existing devices can receive updates.
3. Save the same app HTTPS origin under `schedule_push_app_origin` and the same runner secret under `schedule_push_cron_secret` in Supabase Vault. Run [the cron setup SQL](../supabase/operations/schedule-push-cron.sql) after deploying. Supabase checks for pending jobs each minute and calls the runner only when work is due. The cron sends a short-lived signature and a single-use nonce. The signing key stays in Vault and the server environment.
4. Sign in as a test employee on an iPhone and an Android phone. Enable push, close Workeasy, edit a confirmed shift as a manager, and tap the notification. Verify the specific before and after times. Repeat with an expired browser session and verify sign-in leads back to the same detail.

Safari versions with Declarative Web Push use the notification’s embedded destination. Other supported browsers, including Android Chrome, open the same destination from the service worker. Test cold launch and backgrounded, locked-device notification taps separately on iPhone.

Delivery is at least once. If a provider accepts a push while database acknowledgement fails, the runner can resend it with the same provider topic and notification tag. The queue retries transient provider failures up to five attempts and drops deliveries that become ineligible or older than 24 hours. HTTP 404 and 410 remove invalid device subscriptions. Providers may delay delivery when a device is offline or suppress visible alerts according to device settings.

The cron can be paused with `select cron.unschedule('workeasy-schedule-push');`.
