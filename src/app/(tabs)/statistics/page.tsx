"use client";

import type React from "react";
import Link from "next/link";
import PullToRefreshComponent from "@/components/PullToRefreshComponent";
import WeeklyStreak from "@/components/WeeklyStreak";
import { SymbolView } from "@/components/SymbolView";
import { useWorkoutSessions } from "@/context/workout-sessions";

const NAV_ITEMS = [
  { key: "volume", title: "Volume", subtitle: "Total weight lifted over time", icon: "chart.bar.fill" },
  { key: "duration", title: "Duration", subtitle: "How long your sessions last", icon: "clock.fill" },
  { key: "reps-weight", title: "Reps vs Weight", subtitle: "Relationship between load and reps", icon: "scalemass.fill" },
  { key: "reps", title: "Reps", subtitle: "Total reps completed over time", icon: "number" },
] as const;

export default function StatisticsScreen() {
  const { workoutSessions } = useWorkoutSessions();

  return (
    <PullToRefreshComponent>
      <h1 className="mb-5 font-sans-bold text-3xl text-text-primary">Statistics</h1>
      <WeeklyStreak workoutSessions={workoutSessions} />
      <h2 className="mb-3 font-sans-semibold text-lg text-text-primary">Breakdown</h2>
      {NAV_ITEMS.map((item, i) => (
        <Link
          key={item.key}
          style={{ "--i": i + 2 } as React.CSSProperties}
          href={`/statistics/${item.key}`}
          className="stagger mb-3 flex animate-fade-up flex-row items-center gap-3 rounded-3xl border-2 border-primary bg-background/80 p-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-primary bg-primary/10">
            <SymbolView name={item.icon} size={20} />
          </span>
          <span className="flex-1">
            <span className="block font-sans-semibold text-base text-text-primary">{item.title}</span>
            <span className="block font-sans-regular text-sm text-text-secondary">{item.subtitle}</span>
          </span>
          <SymbolView name="chevron.right" tintColor="#7A7A7A" size={14} weight="bold" />
        </Link>
      ))}
    </PullToRefreshComponent>
  );
}
