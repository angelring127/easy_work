"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t, type Locale } from "@/lib/i18n";

const settingsUrl = "/api/schedule/push";

interface ReadyPush {
  registration: ServiceWorkerRegistration;
  subscription: PushSubscription | null;
}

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
  const [ready, setReady] = useState<ReadyPush | null>(null);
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
        const registration = await navigator.serviceWorker.ready;
        let subscription = await registration.pushManager.getSubscription();
        if (subscription?.options.applicationServerKey) {
          const existing = new Uint8Array(subscription.options.applicationServerKey);
          const serverKey = applicationKey(settings.publicKey);
          if (existing.length !== serverKey.length || existing.some((byte, index) => byte !== serverKey[index])) {
            await subscription.unsubscribe();
            subscription = null;
          }
        }
        if (controller.signal.aborted) return;
        setReady({ registration, subscription });
        setEnabled(settings.enabled && Boolean(subscription));
        if (Notification.permission === "denied") setNotice("denied");
      } catch {
        if (!controller.signal.aborted) setNotice("error");
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function toggle() {
    if (!key || !ready) return;
    setPending(true);
    setNotice(null);
    const { registration } = ready;
    let subscription = ready.subscription;
    try {
      if (enabled) {
        const response = await fetch(settingsUrl, { method: "DELETE" });
        if (!response.ok) throw new Error("Unable to remove push subscription");
        setEnabled(false);
        await subscription?.unsubscribe();
        setReady({ registration, subscription: null });
        return;
      }

      // Start Safari's subscription and permission prompt in the click's activation.
      subscription ??= await registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: applicationKey(key),
      });
      setReady({ registration, subscription });
      const response = await fetch(settingsUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...subscription.toJSON(), locale }),
      });
      if (!response.ok) throw new Error("Unable to save push subscription");
      setEnabled(true);
    } catch {
      const denied = !enabled && Notification.permission === "denied";
      setNotice(denied ? "denied" : "error");
    } finally {
      setPending(false);
    }
  }

  if (!key) return null;
  const canToggle = ready && (enabled || notice !== "denied");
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
