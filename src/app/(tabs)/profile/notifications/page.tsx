"use client";

import React from "react";
import { inputClass, PrimaryButton } from "@/components/Sheet";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { useAuth } from "@/context/auth";
import { useUpdateProfile, useUserData } from "@/hooks/use-user-data";
import { BASE_URL } from "@/lib/constants";
import { currentSubscription, pushSupport, subscribeToPush, type PushSupport } from "@/lib/push-client";
import showToast from "@/lib/toast";
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from "@/lib/types";

const LEADS = [
  { value: 0, label: "At start" },
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hour" },
  { value: 120, label: "2 hours" },
];

type DeviceState = "checking" | "on" | "off" | "denied";

export default function NotificationsPage() {
  const { fetchWithAuth } = useAuth();
  const { userData, updateUserData } = useUserData();
  const updateProfile = useUpdateProfile();
  const [support, setSupport] = React.useState<PushSupport | null>(null);
  const [device, setDevice] = React.useState<DeviceState>("checking");
  const [busy, setBusy] = React.useState(false);
  const settings: NotificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS, ...(userData?.notificationSettings ?? {}) };

  React.useEffect(() => {
    let alive = true;
    const s = pushSupport();
    (async () => {
      const sub = s.ok ? await currentSubscription().catch(() => null) : null;
      if (!alive) return;
      setSupport(s);
      setDevice(!s.ok ? "off" : Notification.permission === "denied" ? "denied" : sub ? "on" : "off");
    })();
    return () => {
      alive = false;
    };
  }, []);

  const turnOn = async () => {
    setBusy(true);
    try {
      const sub = await subscribeToPush();
      const r = await fetchWithAuth(`${BASE_URL}/api/push/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      if (!r.ok) throw new Error("server");
      setDevice("on");
      showToast("successToast", "Notifications are on for this device.");
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === "denied") {
        setDevice("denied");
        showToast("errorToast", "Notifications are blocked. Allow them in your browser settings.");
      } else if (msg !== "dismissed") {
        showToast("errorToast", "Cannot turn on notifications. Try again later.");
      }
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await fetchWithAuth(`${BASE_URL}/api/push/subscribe`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setDevice("off");
      showToast("successToast", "Notifications are off for this device.");
    } catch {
      showToast("errorToast", "Cannot turn off notifications. Try again later.");
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setBusy(true);
    try {
      const r = await fetchWithAuth(`${BASE_URL}/api/push/test`, { method: "POST" });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error);
      showToast("successToast", "Test notification sent.");
    } catch (e) {
      showToast("errorToast", (e as Error).message || "Cannot send a test notification.");
    } finally {
      setBusy(false);
    }
  };

  // Optimistic: flip the switch now, roll back if saving fails
  const change = (patch: Partial<NotificationSettings>) => {
    const next = { ...settings, ...patch };
    updateUserData({ notificationSettings: next });
    updateProfile({ notificationSettings: next }).catch(() => {
      updateUserData({ notificationSettings: settings });
      showToast("errorToast", "Cannot save notification settings.");
    });
  };

  return (
    <>
      <StackHeader fallback="/profile" />
      <div className="pb-tabbar px-4">
        <div className="flex flex-col items-center pb-6">
          <div className={device === "on" ? "animate-pop" : ""}>
            <SymbolView name="bell.fill" tintColor={device === "on" ? "#ff9100" : "#ffffff"} weight="bold" size={64} />
          </div>
          <h1 className="mt-4 animate-fade-up font-sans-heavy text-3xl text-text-primary">Notifications</h1>
          <p className="mt-1 animate-fade-up text-center font-sans-regular text-sm text-text-secondary">
            Reminders for your planned workouts, right on your phone.
          </p>
        </div>

        {/* This device */}
        <section className="stagger mb-6 animate-fade-up" style={{ "--i": 1 } as React.CSSProperties}>
          <h2 className="mb-2 font-sans-bold text-lg text-text-secondary">This device</h2>
          <div className="rounded-3xl border-2 border-primary bg-background/80 p-4">
            {support === null || device === "checking" ? (
              <p className="font-sans-regular text-sm text-text-secondary">Checking…</p>
            ) : !support.ok ? (
              <Unsupported reason={support.reason} />
            ) : device === "denied" ? (
              <p className="font-sans-regular text-sm text-text-secondary">
                Notifications are blocked for Peak. Allow them in your browser&apos;s site settings (on iPhone: Settings →
                Notifications → Peak), then come back here.
              </p>
            ) : (
              <>
                <div className="mb-4 flex items-center gap-3">
                  <span className={`size-2.5 rounded-full ${device === "on" ? "bg-[#4ade80]" : "bg-text-secondary"}`} />
                  <span className="font-sans-semibold text-base text-text-primary">
                    {device === "on" ? "Notifications are on" : "Notifications are off"}
                  </span>
                </div>
                {device === "on" ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={sendTest}
                      disabled={busy}
                      className="pressable flex-1 rounded-full bg-white py-3 font-sans-bold text-sm text-background disabled:opacity-40"
                    >
                      Send a test
                    </button>
                    <button
                      type="button"
                      onClick={turnOff}
                      disabled={busy}
                      className="pressable flex-1 rounded-full border border-primary py-3 font-sans-bold text-sm text-text-primary disabled:opacity-40"
                    >
                      Turn off
                    </button>
                  </div>
                ) : (
                  <PrimaryButton onClick={turnOn} disabled={busy}>
                    {busy ? "Turning on..." : "Turn on notifications"}
                  </PrimaryButton>
                )}
              </>
            )}
          </div>
        </section>

        {/* What to send */}
        <section className="stagger animate-fade-up" style={{ "--i": 2 } as React.CSSProperties}>
          <h2 className="mb-2 font-sans-bold text-lg text-text-secondary">What to send</h2>
          <div className="overflow-hidden rounded-3xl border-2 border-primary bg-background/80">
            <ToggleRow
              icon="stopwatch"
              title="Workout reminders"
              subtitle="Before each workout you haven't started"
              checked={settings.workoutReminders}
              onChange={(v) => change({ workoutReminders: v })}
            />
            {settings.workoutReminders && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4">
                {LEADS.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    onClick={() => change({ reminderLeadMinutes: l.value })}
                    className={`pressable shrink-0 rounded-full border px-3 py-1.5 font-sans-semibold text-xs ${
                      settings.reminderLeadMinutes === l.value ? "border-white bg-white text-background" : "border-primary text-text-primary"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
            <div className="border-t border-primary">
              <ToggleRow
                icon="calendar"
                title="Daily plan"
                subtitle="A morning overview of today's workouts"
                checked={settings.dailySummary}
                onChange={(v) => change({ dailySummary: v })}
              />
              {settings.dailySummary && (
                <div className="flex items-center justify-between gap-3 px-4 pb-4">
                  <span className="font-sans-medium text-sm text-text-secondary">Send at</span>
                  <input
                    type="time"
                    value={settings.dailySummaryTime}
                    onChange={(e) => e.target.value && change({ dailySummaryTime: e.target.value })}
                    className={`${inputClass} w-32 py-2 [color-scheme:dark]`}
                  />
                </div>
              )}
            </div>
          </div>
          <p className="mt-3 px-1 font-sans-regular text-xs text-text-secondary">
            These settings apply to every device where notifications are on.
          </p>
        </section>
      </div>
    </>
  );
}

function Unsupported({ reason }: { reason: "ios-browser" | "unsupported" | "not-configured" }) {
  if (reason === "ios-browser") {
    return (
      <div>
        <p className="font-sans-semibold text-base text-text-primary">Add Peak to your Home Screen first</p>
        <p className="mt-1 font-sans-regular text-sm text-text-secondary">
          On iPhone and iPad (iOS 16.4 or later), Safari only sends notifications to web apps opened from the Home Screen.
        </p>
        <ol className="mt-3 flex flex-col gap-2">
          {[
            "Tap the Share button in Safari",
            'Choose "Add to Home Screen"',
            "Open Peak from the new icon and come back here",
          ].map((step, i) => (
            <li key={step} className="flex items-center gap-3 rounded-2xl bg-primary/60 px-3 py-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-2 font-sans-bold text-xs text-background">
                {i + 1}
              </span>
              <span className="font-sans-medium text-sm text-text-primary">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <p className="font-sans-regular text-sm text-text-secondary">
      {reason === "not-configured"
        ? "Push notifications aren't set up on the server yet (VAPID keys are missing)."
        : "This browser can't receive web notifications. Try Chrome on Android, or Peak added to the Home Screen on iPhone."}
    </p>
  );
}

function ToggleRow({
  icon,
  title,
  subtitle,
  checked,
  onChange,
}: {
  icon: string;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-4 py-4">
      <SymbolView name={icon} weight="bold" size={18} />
      <span className="flex-1">
        <span className="block font-sans-semibold text-base text-text-primary">{title}</span>
        <span className="block font-sans-regular text-xs text-text-secondary">{subtitle}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-[31px] w-[51px] shrink-0 rounded-full bg-[#39393d] transition-colors duration-300 peer-checked:bg-[#34c759] peer-focus-visible:ring-2 peer-focus-visible:ring-white after:absolute after:top-[2px] after:left-[2px] after:size-[27px] after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-300 after:ease-spring peer-checked:after:translate-x-5"
      />
    </label>
  );
}
