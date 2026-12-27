/* global self, clients */

const changeId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const locales = new Set(["ko", "en", "ja"]);

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));

self.addEventListener("push", (event) => {
  let data;
  try {
    data = event.data?.json();
  } catch {
    return;
  }
  if (!data || !changeId.test(data.id) || !locales.has(data.locale) ||
    typeof data.title !== "string" || typeof data.body !== "string") return;

  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    icon: "/easynext.png",
    tag: `schedule-change-${data.id}`,
    data: { id: data.id, locale: data.locale },
  }));
});

self.addEventListener("notificationclick", (event) => {
  const { id, locale } = event.notification.data ?? {};
  event.notification.close();
  if (!changeId.test(id) || !locales.has(locale)) return;
  const target = new URL(`/${locale}/my-schedule/changes/${id}`, self.location.origin);

  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const window of windows) {
      if (window.url === target.href) return window.focus();
    }
    return clients.openWindow(target.href);
  })());
});
