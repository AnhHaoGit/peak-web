"use client";

import React from "react";
import PullToRefreshComponent from "@/components/PullToRefreshComponent";
import { SessionCard } from "@/components/SessionCard";
import { SymbolView } from "@/components/SymbolView";
import { BASE_URL } from "@/lib/constants";
import showToast from "@/lib/toast";
import type { WorkoutSession } from "@/lib/types";
import { useAuth } from "@/context/auth";
import { useWorkoutSessions } from "@/context/workout-sessions";

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const getMonthsBetween = (start: Date, end: Date) => {
  const months: { year: number; month: number }[] = [];
  const cur = new Date(start.getFullYear(), start.getMonth(), 1);
  const last = new Date(end.getFullYear(), end.getMonth(), 1);
  while (cur <= last) {
    months.push({ year: cur.getFullYear(), month: cur.getMonth() });
    cur.setMonth(cur.getMonth() + 1);
  }
  return months;
};

const getMonthMatrix = (year: number, month: number) => {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const matrix: (Date | null)[][] = [];
  let week: (Date | null)[] = Array(firstWeekday).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    week.push(new Date(year, month, d));
    if (week.length === 7) {
      matrix.push(week);
      week = [];
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null);
    matrix.push(week);
  }
  return matrix;
};

const getFireColor = (sessionsOnDay: WorkoutSession[]) =>
  sessionsOnDay.every((s) => s.status === "Completed") ? "#ff9100" : "#5c3d1a";

const formatDuration = (startedAt?: string, finishedAt?: string) => {
  if (!startedAt || !finishedAt) return null;
  const total = Math.max(0, Math.floor((new Date(finishedAt).getTime() - new Date(startedAt).getTime()) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${p(h)}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
};

const isPickedClasses = "p-2 bg-white rounded-full";
const isNotPickedClasses = "p-2 border-2 border-primary rounded-full";

export default function Calendar() {
  const { user, fetchWithAuth } = useAuth();
  const { workoutSessions, saveWorkoutSessions, deleteWorkoutSession } = useWorkoutSessions();
  const [isDisplayingListView, setIsDisplayingListView] = React.useState(false);
  const [listFilter, setListFilter] = React.useState<"all" | "completed" | "remaining">("all");

  React.useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const response = await fetchWithAuth(`${BASE_URL}/api/database/workout-sessions`, { method: "GET" });
        if (!response.ok) throw new Error();
        saveWorkoutSessions(await response.json());
      } catch (error) {
        console.error("Failed to load workout sessions", error);
        showToast("errorToast", "Failed to load workout sessions. Check your Internet connection");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchWithAuth, user]);

  const months = React.useMemo(() => {
    if (workoutSessions.length === 0) return getMonthsBetween(new Date(), new Date());
    const dates = workoutSessions.map((s) => new Date(s.date).getTime());
    return getMonthsBetween(new Date(Math.min(...dates)), new Date(Math.max(...dates)));
  }, [workoutSessions]);

  const dayMap = React.useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    workoutSessions.forEach((s) => {
      const key = isoDate(new Date(s.date));
      map.set(key, [...(map.get(key) ?? []), s]);
    });
    return map;
  }, [workoutSessions]);

  const handleDeleteWorkoutSession = async (_id: string) => {
    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-sessions`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id }),
      });
      if (!res.ok) throw new Error();
      deleteWorkoutSession(_id);
    } catch {
      showToast("errorToast", "Cannot delete workout session. Check your internet connection.");
    }
  };

  const filteredAndSortedSessions = React.useMemo(
    () =>
      workoutSessions
        .filter((s) =>
          listFilter === "completed" ? s.status === "Completed" : listFilter === "remaining" ? s.status !== "Completed" : true,
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [workoutSessions, listFilter],
  );

  return (
    <PullToRefreshComponent>
      <div className="flex flex-row items-center justify-between">
        <h1 className="font-sans-bold text-3xl text-text-primary">Calendar</h1>
        <div className="flex flex-row items-center justify-between gap-4">
          <button
            type="button"
            aria-label="Calendar view"
            onClick={() => setIsDisplayingListView(false)}
            className={isDisplayingListView ? isNotPickedClasses : isPickedClasses}
          >
            <SymbolView name="calendar" tintColor={isDisplayingListView ? "#ffffff" : "#000000"} weight="bold" size={24} />
          </button>
          <button
            type="button"
            aria-label="List view"
            onClick={() => setIsDisplayingListView(true)}
            className={isDisplayingListView ? isPickedClasses : isNotPickedClasses}
          >
            <SymbolView name="line.3.horizontal" tintColor={!isDisplayingListView ? "#ffffff" : "#000000"} weight="bold" size={24} />
          </button>
        </div>
      </div>

      {isDisplayingListView && (
        <div className="mt-4 flex flex-row gap-2">
          {(
            [
              { key: "remaining", label: "Not completed" },
              { key: "completed", label: "Completed" },
              { key: "all", label: "All" },
            ] as const
          ).map((tab) => (
            <button
              type="button"
              key={tab.key}
              onClick={() => setListFilter(tab.key)}
              className={`rounded-full px-4 py-2 ${listFilter === tab.key ? "border-2 border-white bg-white" : "border-2 border-primary"}`}
            >
              <span className={`font-sans-semibold text-sm ${listFilter === tab.key ? "text-black" : "text-text-primary"}`}>
                {tab.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {isDisplayingListView ? (
        <div className="mt-6">
          {filteredAndSortedSessions.length === 0 ? (
            <div className="rounded-3xl border border-primary bg-background/70 p-4">
              <p className="font-sans-regular text-text-secondary">
                {listFilter === "completed"
                  ? "No completed workouts yet."
                  : listFilter === "remaining"
                    ? "No remaining workouts. Nice work!"
                    : "No workouts scheduled. Create one with the plus button in the home page."}
              </p>
            </div>
          ) : (
            filteredAndSortedSessions.map((session) => (
              <SessionCard
                key={session._id}
                session={session}
                extra={session.status === "Completed" ? formatDuration(session.startedAt, session.finishedAt) : null}
                onDelete={handleDeleteWorkoutSession}
              />
            ))
          )}
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          {months.map(({ year, month }) => (
            <div key={`${year}-${month}`} className="rounded-2xl border-2 border-primary bg-background/90 p-4">
              <p className="mb-3 font-sans-bold text-lg text-text-primary">
                {new Date(year, month, 1).toLocaleString(undefined, { month: "long", year: "numeric" })}
              </p>
              <div className="mb-2 grid grid-cols-7">
                {weekDays.map((d) => (
                  <span key={d} className="text-center font-sans-semibold text-xs text-text-secondary">
                    {d}
                  </span>
                ))}
              </div>
              {getMonthMatrix(year, month).map((week, i) => (
                <div key={i} className="mb-2 grid grid-cols-7">
                  {week.map((day, j) => {
                    const sessionsOnDay = day ? (dayMap.get(isoDate(day)) ?? []) : [];
                    return (
                      <div key={j} className="flex items-center justify-center">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md">
                          {day && sessionsOnDay.length > 0 ? (
                            <SymbolView name="flame.fill" tintColor={getFireColor(sessionsOnDay)} weight="bold" size={24} />
                          ) : (
                            <span className="font-sans-regular text-sm text-text-primary">{day ? day.getDate() : "-"}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </PullToRefreshComponent>
  );
}
