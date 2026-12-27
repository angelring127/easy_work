"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t, type Locale } from "@/lib/i18n";

const settingsUrl = "/api/schedule/push";

function applicationKey(value: string) {
  const padded = value.padEnd(Math.ceil(value.length / 4) * 4, "=").replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(window.atob(padded), (char) => char.charCodeAt(0));
}

function needsHomeScreen() {
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return appleMobile && !window.matchMedia("(display-mode: standalone)").matches
    && (navigator as Navigator & { standalone?: boolean }).standalone !== true;
}

export function SchedulePushSettings({ locale }: { locale: Locale }) {
  const [key, setKey] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(settingsUrl, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) return;
        const settings = await response.json();
        if (!settings.publicKey) return;
        setKey(settings.publicKey);
        if (needsHomeScreen()) {
          setNotice("install");
          return;
        }
        if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
          setNotice("unsupported");
          return;
        }
        await navigator.serviceWorker.register("/schedule-push-worker.js", { updateViaCache: "none" });
        const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
        if (controller.signal.aborted) return;
        setEnabled(settings.enabled && Boolean(subscription) && Notification.permission === "granted");
        if (Notification.permission === "denied") setNotice("denied");
      } catch {
        if (!controller.signal.aborted) setNotice("error");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function toggle() {
    if (!key) return;
    setPending(true);
    setNotice(null);
    try {
      // Ask immediately so Safari can associate the prompt with this tap.
      if (!enabled && await Notification.requestPermission() !== "granted") {
        setNotice(Notification.permission === "denied" ? "denied" : "permissionRequired");
        return;
      }

      await navigator.serviceWorker.register("/schedule-push-worker.js", { updateViaCache: "none" });
      const { pushManager } = await navigator.serviceWorker.ready;
      let subscription = await pushManager.getSubscription();
      if (enabled) {
        const response = await fetch(settingsUrl, { method: "DELETE" });
        if (!response.ok) throw new Error("Unable to remove push subscription");
        setEnabled(false);
        await subscription?.unsubscribe();
        return;
      }

      const serverKey = applicationKey(key);
      if (subscription?.options.applicationServerKey) {
        const existing = new Uint8Array(subscription.options.applicationServerKey);
        if (existing.length !== serverKey.length || existing.some((byte, index) => byte !== serverKey[index])) {
          await subscription.unsubscribe();
          subscription = null;
        }
      }
      subscription ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey });
      const response = await fetch(settingsUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...subscription.toJSON(), locale }),
      });
      if (!response.ok) throw new Error("Unable to save push subscription");
      setEnabled(true);
    } catch {
      setNotice("error");
    } finally {
      setPending(false);
    }
  }

  if (!key) return null;
  const canToggle = notice !== "install" && notice !== "unsupported" && notice !== "denied";
  return (
    <section className="rounded-xl border bg-card p-3" aria-label={t("schedulePush.settings", locale)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Bell className="size-4" aria-hidden="true" />
          {t("schedulePush.settings", locale)}
        </h2>
        {canToggle && (
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={toggle}>
            {t(enabled ? "schedulePush.disable" : "schedulePush.enable", locale)}
          </Button>
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground" role="status">
        {t(notice ? `schedulePush.${notice}` : enabled ? "schedulePush.enabled" : "schedulePush.description", locale)}
      </p>
    </section>
  );
}
