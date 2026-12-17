"use client";

import * as React from "react";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { BASE_URL } from "@/lib/constants";
import showToast from "@/lib/toast";
import { useAuth } from "@/context/auth";
import { useUser } from "@/context/user";

const Checkbox = ({ checked }: { checked: boolean }) => (
  <span
    aria-hidden
    className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
      checked ? "border-accent-2 bg-accent-2" : "border-white"
    }`}
  >
    {checked && <SymbolView name="checkmark" tintColor="#ffffff" size={12} weight="bold" />}
  </span>
);

export default function EditWorkoutRoutine() {
  const { fetchWithAuth, user } = useAuth();
  const { userData, updateUserData } = useUser();
  // Optimistic choice while saving; otherwise mirror userData like the iOS app
  // (no routine yet => "Weekly Fixed" is checked).
  const [pending, setPending] = React.useState<"daily" | "weekly" | null>(null);
  const routine = pending ?? (userData ? (userData.routine === "daily" ? "daily" : "weekly") : null);
  const isOnTheGoChecked = routine === "daily";
  const isWeeklyFixedChecked = routine === "weekly";

  // Load user data if this page is opened directly (iOS always passes through Home first)
  React.useEffect(() => {
    if (!user || userData) return;
    fetchWithAuth(`${BASE_URL}/api/database/user`, { method: "GET" })
      .then(async (r) => r.ok && updateUserData(await r.json()))
      .catch(() => {});
  }, [user, userData, fetchWithAuth, updateUserData]);

  const handleChangeRoutine = async (routine: "daily" | "weekly") => {
    try {
      const response = await fetchWithAuth(`${BASE_URL}/api/database/routine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routine, sub: user?.sub }),
      });
      if (!response.ok) throw new Error(`Routine update failed with status ${response.status}`);
      updateUserData({ routine });
      setPending(null);
      showToast("successToast", "Update workout routine successfully!");
    } catch {
      setPending(null);
      showToast("errorToast", "Cannot update workout routine. Try again later.");
    }
  };

  const select = (onTheGo: boolean) => {
    setPending(onTheGo ? "daily" : "weekly");
    handleChangeRoutine(onTheGo ? "daily" : "weekly");
  };

  return (
    <>
      <StackHeader fallback="/profile" />
      <div className="flex flex-col items-center px-4 pt-10">
        <SymbolView name="calendar.badge.clock" weight="bold" size={80} />
        <h1 className="mt-5 text-center font-sans-bold text-2xl text-text-primary">Select your workout routine</h1>
        <p className="mt-1 text-center font-sans-regular text-sm text-text-secondary">
          Choose how you&apos;d like to plan your training
        </p>

        <div className="mt-8 flex w-full flex-col gap-4">
          <button
            type="button"
            role="radio"
            aria-checked={isOnTheGoChecked}
            onClick={() => !isOnTheGoChecked && select(true)}
            className={`flex w-full flex-row items-center gap-3 rounded-3xl border-2 bg-background/80 p-4 text-left ${
              isOnTheGoChecked ? "border-accent-2" : "border-primary"
            }`}
          >
            <Checkbox checked={isOnTheGoChecked} />
            <span className="flex-1">
              <span className="block font-sans-bold text-lg text-text-primary">On-the-Go</span>
              <span className="mt-0.5 block font-sans-regular text-sm text-text-secondary">
                Plan a one-time workout whenever you&apos;re ready.
              </span>
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={isWeeklyFixedChecked}
            onClick={() => !isWeeklyFixedChecked && select(false)}
            className={`flex w-full flex-row items-center gap-3 rounded-3xl border-2 bg-background/80 p-4 text-left ${
              isWeeklyFixedChecked ? "border-accent-2" : "border-primary"
            }`}
          >
            <Checkbox checked={isWeeklyFixedChecked} />
            <span className="flex-1">
              <span className="block font-sans-bold text-lg text-text-primary">Weekly Fixed</span>
              <span className="mt-0.5 block font-sans-regular text-sm text-text-secondary">
                Keep your training consistent every single week.
              </span>
            </span>
            {isWeeklyFixedChecked && (
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary bg-primary/10">
                <SymbolView name="pencil" weight="bold" size={15} />
              </span>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
