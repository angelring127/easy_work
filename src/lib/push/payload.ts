import { t, type Locale } from "@/lib/i18n";

export function schedulePushPayload(origin: string, id: string, locale: Locale) {
  return {
    web_push: 8030,
    notification: {
      title: t("schedulePush.title", locale),
      body: t("schedulePush.body", locale),
      lang: locale,
      navigate: new URL(`/${locale}/my-schedule/changes/${id}`, origin).href,
      icon: new URL("/workeasy-192.png", origin).href,
      tag: `schedule-change-${id}`,
    },
  };
}
