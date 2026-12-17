"use client";

import React from "react";
import { useAuth } from "@/context/auth";
import { useUser } from "@/context/user";
import { useWorkoutSessions } from "@/context/workout-sessions";
import { BASE_URL } from "@/lib/constants";
import showToast from "@/lib/toast";
import { Spinner } from "./Spinner";

const THRESHOLD = 70;

/** Touch pull-to-refresh that reloads user data + sessions, like the iOS RefreshControl. */
const PullToRefreshComponent = ({ children }: { children: React.ReactNode }) => {
  const [refreshing, setRefreshing] = React.useState(false);
  const [pull, setPull] = React.useState(0);
  const startY = React.useRef<number | null>(null);
  const { user, fetchWithAuth } = useAuth();
  const { updateUserData } = useUser();
  const { saveWorkoutSessions } = useWorkoutSessions();

  const refreshData = React.useCallback(async () => {
    if (!user) return;
    try {
      const [userResponse, sessionsResponse] = await Promise.all([
        fetchWithAuth(`${BASE_URL}/api/database/user`, { method: "GET" }),
        fetchWithAuth(`${BASE_URL}/api/database/workout-sessions`, { method: "GET" }),
      ]);
      if (userResponse.ok) updateUserData(await userResponse.json());
      if (sessionsResponse.ok) saveWorkoutSessions(await sessionsResponse.json());
      if (!userResponse.ok || !sessionsResponse.ok) throw new Error("Failed to refresh data");
    } catch (error) {
      console.error("Failed to refresh data", error);
      showToast("errorToast", "Failed to refresh data. Check your internet connection.");
    }
  }, [fetchWithAuth, saveWorkoutSessions, updateUserData, user]);

  const onTouchStart = (e: React.TouchEvent) => {
    startY.current = window.scrollY <= 0 && !refreshing ? e.touches[0].clientY : null;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current === null) return;
    const delta = e.touches[0].clientY - startY.current;
    setPull(delta > 0 ? Math.min(delta * 0.5, 110) : 0);
  };
  const onTouchEnd = () => {
    if (startY.current === null) return;
    startY.current = null;
    if (pull >= THRESHOLD) {
      setRefreshing(true);
      setPull(50);
      refreshData().finally(() => {
        setRefreshing(false);
        setPull(0);
      });
    } else {
      setPull(0);
    }
  };

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className="pt-safe pb-tabbar min-h-dvh bg-background px-4"
    >
      <div
        className="flex items-end justify-center overflow-hidden transition-[height] duration-150"
        style={{ height: pull }}
      >
        <div className="pb-3" style={{ opacity: Math.min(pull / THRESHOLD, 1) }}>
          <Spinner />
        </div>
      </div>
      {children}
    </div>
  );
};

export default PullToRefreshComponent;
