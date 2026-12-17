"use client";

import React from "react";
import Link from "next/link";
import PullToRefreshComponent from "@/components/PullToRefreshComponent";
import WeeklyStreak from "@/components/WeeklyStreak";
import { SessionCard } from "@/components/SessionCard";
import { Spinner } from "@/components/Spinner";
import { SymbolView } from "@/components/SymbolView";
import { BASE_URL, sessionsUrl } from "@/lib/constants";
import showToast from "@/lib/toast";
import { useAuth } from "@/context/auth";
import { useUser } from "@/context/user";
import { useWorkoutSessions } from "@/context/workout-sessions";
import { useDisplayProfile } from "@/hooks/use-user-data";

export default function HomeScreen() {
  const { user, isLoading, fetchWithAuth } = useAuth();
  const { userData, updateUserData } = useUser();
  const { workoutSessions, saveWorkoutSessions, deleteWorkoutSession } = useWorkoutSessions();
  const profile = useDisplayProfile();

  const todaySessions = React.useMemo(() => {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    return workoutSessions
      .filter((s) => {
        const d = new Date(s.date);
        return d >= startOfDay && d < endOfDay;
      })
      .sort((a, b) => {
        const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
        return dateDiff !== 0 ? dateDiff : new Date(a.time).getTime() - new Date(b.time).getTime();
      });
  }, [workoutSessions]);

  React.useEffect(() => {
    if (!user || userData) return;
    (async () => {
      try {
        const response = await fetchWithAuth(`${BASE_URL}/api/database/user`, { method: "GET" });
        if (!response.ok) throw new Error();
        updateUserData(await response.json());
      } catch (error) {
        console.error("Failed to load user data", error);
        showToast("errorToast", "Failed to load user data. Check your Internet connection");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchWithAuth, user]);

  React.useEffect(() => {
    if (!user || workoutSessions.length > 0) return;
    (async () => {
      try {
        const response = await fetchWithAuth(sessionsUrl(), { method: "GET" });
        if (response.ok) saveWorkoutSessions(await response.json());
      } catch (error) {
        console.error("Failed to load workout sessions", error);
        showToast("errorToast", "Failed to load workout sessions. Check your Internet connection");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchWithAuth, user]);

  const handleDeleteWorkoutSession = async (_id: string) => {
    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-sessions`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id }),
      });
      if (res.ok) deleteWorkoutSession(_id);
    } catch (error) {
      console.error("Failed to delete workout session", error);
      showToast("errorToast", "Failed to delete workout session. Check your Internet connection");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (!user) return null;

  return (
    <PullToRefreshComponent>
      <div className="mb-6 flex w-full animate-fade-up flex-row items-center justify-between pt-2">
        <div className="flex flex-row items-center gap-4">
          <div className="flex aspect-square h-[90px] items-center justify-center rounded-full border-2 border-primary bg-background">
            <div className="flex h-[90%] w-[90%] items-center justify-center rounded-full border-2 bg-primary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {profile.picture && <img src={profile.picture} alt="" referrerPolicy="no-referrer" className="h-full w-full rounded-full object-cover" />}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-sans-regular text-lg text-text-secondary">Welcome back !</span>
            <span className="font-sans-bold text-3xl text-text-primary">{profile.name}</span>
          </div>
        </div>
        <Link href="/add-workout-session" aria-label="Add workout session" className="pressable -m-2 animate-pop p-2">
          <SymbolView name="plus" weight="bold" size={30} />
        </Link>
      </div>

      <div className="stagger animate-fade-up" style={{ "--i": 1 } as React.CSSProperties}>
        <WeeklyStreak workoutSessions={workoutSessions} />
      </div>

      <div className="stagger w-full animate-fade-up" style={{ "--i": 2 } as React.CSSProperties}>
        <h2 className="mb-3 font-sans-bold text-2xl text-text-primary">Today&apos;s workout</h2>
        {todaySessions.length === 0 ? (
          <div className="rounded-3xl border-2 border-primary bg-background/70 p-4">
            <p className="font-sans-regular text-text-secondary">
              No workouts scheduled for today. Create one with the plus button, or set up a weekly plan in Profile.
            </p>
          </div>
        ) : (
          todaySessions.map((session, i) => (
            <div key={session._id} className="stagger animate-fade-up" style={{ "--i": i + 3 } as React.CSSProperties}>
              <SessionCard session={session} onDelete={handleDeleteWorkoutSession} />
            </div>
          ))
        )}
      </div>
    </PullToRefreshComponent>
  );
}
