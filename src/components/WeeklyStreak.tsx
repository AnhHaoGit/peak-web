"use client";

import React from "react";
import type { WorkoutSession } from "@/lib/types";
import { SymbolView } from "./SymbolView";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
type DayStatus = "completed" | "planned" | "empty";

const toMondayFirstIndex = (jsDay: number) => (jsDay + 6) % 7;
const isSameLocalDate = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const getStartOfWeek = (date: Date) => {
  const start = new Date(date);
  start.setDate(date.getDate() - toMondayFirstIndex(date.getDay()));
  start.setHours(0, 0, 0, 0);
  return start;
};

const WeeklyStreak = ({ workoutSessions }: { workoutSessions: WorkoutSession[] }) => {
  const weekDays = React.useMemo(() => {
    const today = new Date();
    const startOfWeek = getStartOfWeek(today);
    return Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + offset);
      const sessionsOnDay = workoutSessions.filter((s) => isSameLocalDate(new Date(s.date), date));
      let status: DayStatus = "empty";
      if (sessionsOnDay.some((s) => s.status === "Completed")) status = "completed";
      else if (sessionsOnDay.length > 0) status = "planned";
      return { label: DAY_LABELS[offset], date, status, isToday: isSameLocalDate(date, today) };
    });
  }, [workoutSessions]);

  const weeklyStreak = React.useMemo(() => {
    const completedDates = workoutSessions
      .filter((s) => s.status === "Completed")
      .map((s) => new Date(s.date));
    const hasCompletedInWeek = (weekStart: Date) => {
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);
      return completedDates.some((d) => d >= weekStart && d < weekEnd);
    };
    const cursor = getStartOfWeek(new Date());
    if (!hasCompletedInWeek(cursor)) cursor.setDate(cursor.getDate() - 7);
    let streak = 0;
    for (let i = 0; i < 520; i++) {
      if (!hasCompletedInWeek(cursor)) break;
      streak += 1;
      cursor.setDate(cursor.getDate() - 7);
    }
    return streak;
  }, [workoutSessions]);

  return (
    <div className="mb-6 flex flex-row items-center gap-4 rounded-3xl border-2 border-primary bg-background/80 p-4">
      <div className="flex flex-col items-center justify-center pr-4" style={{ borderRight: "1px solid #2a2a2a" }}>
        <span className="font-sans-bold text-3xl text-accent-2">{weeklyStreak}</span>
        <span className="font-sans-regular text-xs text-text-secondary">week streak</span>
      </div>
      <div className="flex flex-1 flex-row justify-between">
        {weekDays.map((day, i) => (
          <div
            key={day.label + day.date.toISOString()}
            className="stagger flex animate-pop flex-col items-center gap-1"
            style={{ "--i": i + 2 } as React.CSSProperties}
          >
            <SymbolView
              name="flame.fill"
              size={20}
              tintColor={day.status === "completed" ? "#ff9100" : day.status === "planned" ? "#5c3d1a" : "#333333"}
            />
            <span className={`font-sans-medium text-xs ${day.isToday ? "text-text-primary" : "text-text-secondary"}`}>
              {day.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WeeklyStreak;
