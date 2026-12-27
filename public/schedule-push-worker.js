/* global self, clients */

const changePath = /^\/(ko|en|ja)\/my-schedule\/changes\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function scheduleChangeUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value, self.location.origin);
    return url.origin === self.location.origin && changePath.test(url.pathname) && !url.search && !url.hash
      ? url
      : null;
  } catch {
    return null;
  }
}

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("push", (event) => {
  // Preserve the platform's own navigation when it already parsed a declarative push.
  if (event.notification) return;
  let data;
  try {
    data = event.data?.json();
  } catch {
    return;
  }

  const notification = data?.notification;
  const target = scheduleChangeUrl(notification?.navigate);
  if (data?.web_push !== 8030 || !target || typeof notification.title !== "string" ||
    typeof notification.body !== "string") return;
  event.waitUntil(self.registration.showNotification(notification.title, {
    body: notification.body,
    icon: "/workeasy-192.png",
    tag: notification.tag,
    data: { navigate: target.href },
  }));
});

self.addEventListener("notificationclick", (event) => {
  const target = scheduleChangeUrl(event.notification.data?.navigate);
  event.notification.close();
  if (!target) return;

  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const window of windows) {
      if (window.url === target.href) return window.focus();
    }
    return clients.openWindow(target.href);
  })());
});
