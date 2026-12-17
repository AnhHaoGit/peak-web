"use client";

import React from "react";
import Link from "next/link";
import { Spinner } from "@/components/Spinner";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { useUserData } from "@/hooks/use-user-data";
import type { WeeklyPlanItem } from "@/lib/types";
import { todayWeekday, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/workout-exercises";

/**
 * Two ways to train, side by side: one-time workouts whenever you like,
 * and a weekly plan that repeats on its own.
 */
export default function WorkoutRoutine() {
  const { userData } = useUserData();
  const plan = userData?.weeklyPlan ?? [];
  const [today] = React.useState(todayWeekday);

  const byDay = WEEKDAYS.map((_, d) =>
    plan.filter((p) => p.days.includes(d)).sort((a, b) => a.time.localeCompare(b.time)),
  );
  const trainingDays = byDay.filter((l) => l.length > 0).length;

  return (
    <>
      <StackHeader fallback="/profile" />
      <div className="pb-tabbar px-4">
        <div className="flex flex-col items-center pb-6">
          <div className="animate-pop">
            <SymbolView name="calendar.badge.clock" weight="bold" size={72} />
          </div>
          <h1 className="mt-4 animate-fade-up text-center font-sans-heavy text-3xl text-text-primary">Workout routine</h1>
          <p className="mt-1 animate-fade-up text-center font-sans-regular text-sm text-text-secondary">
            Plan a workout any time, and keep a weekly schedule running alongside it.
          </p>
        </div>

        {/* One-time */}
        <section className="stagger mb-6 animate-fade-up" style={{ "--i": 1 } as React.CSSProperties}>
          <h2 className="mb-2 font-sans-bold text-lg text-text-secondary">On the go</h2>
          <Link
            href="/add-workout-session"
            className="flex items-center gap-4 rounded-3xl border-2 border-primary bg-background/80 p-4 transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-3/15">
              <SymbolView name="plus" tintColor="#58c5cc" weight="bold" size={22} />
            </span>
            <span className="flex-1">
              <span className="block font-sans-bold text-lg text-text-primary">One-time workout</span>
              <span className="block font-sans-regular text-sm text-text-secondary">Pick a day and time whenever you&apos;re ready.</span>
            </span>
            <SymbolView name="chevron.right" tintColor="#717171" size={14} />
          </Link>
        </section>

        {/* Weekly */}
        <section className="stagger animate-fade-up" style={{ "--i": 2 } as React.CSSProperties}>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="font-sans-bold text-lg text-text-secondary">Weekly plan</h2>
            {plan.length > 0 && (
              <span className="font-sans-semibold text-xs text-text-secondary">
                {trainingDays} training day{trainingDays === 1 ? "" : "s"} / week
              </span>
            )}
          </div>

          <div className="rounded-3xl border-2 border-primary bg-background/80 p-4">
            <div className="flex justify-between">
              {WEEKDAYS_SHORT.map((label, d) => {
                const active = byDay[d].length > 0;
                return (
                  <div key={d} className="flex flex-col items-center gap-1.5">
                    <span
                      className={`stagger flex size-10 animate-pop items-center justify-center rounded-full font-sans-bold text-sm transition-colors ${
                        active ? "bg-accent-2 text-background" : "bg-primary text-text-secondary"
                      } ${d === today ? "ring-2 ring-white ring-offset-2 ring-offset-black" : ""}`}
                      style={{ "--i": d + 3 } as React.CSSProperties}
                    >
                      {label}
                    </span>
                    <span className={`size-1 rounded-full ${byDay[d].length > 1 ? "bg-accent-2" : "bg-transparent"}`} />
                  </div>
                );
              })}
            </div>

            {userData === null ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : plan.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-primary/50 px-4 py-3 font-sans-regular text-sm text-text-secondary">
                No weekly plan yet. Set up the workouts you repeat every week — each one shows up in Today&apos;s workout on
                its day.
              </p>
            ) : (
              <div className="mt-4 flex flex-col">
                {byDay.map((items, d) => (
                  <div key={d} className={`flex gap-3 py-2.5 ${d ? "border-t border-primary" : ""}`}>
                    <span className={`w-10 shrink-0 pt-0.5 font-sans-bold text-sm ${d === today ? "text-accent-2" : "text-text-secondary"}`}>
                      {WEEKDAYS[d].slice(0, 3)}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      {items.length === 0 ? (
                        <span className="font-sans-regular text-sm text-[#4a4a4a]">Rest day</span>
                      ) : (
                        items.map((item) => <PlanChip key={item.id} item={item} />)
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/profile/edit-workout-routine/plan"
            className="mt-3 flex items-center justify-center gap-2 rounded-full border-2 border-dashed border-accent-2/60 py-3.5 transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <SymbolView name="plus" tintColor="#ff9100" weight="bold" size={14} />
            <span className="font-sans-bold text-base text-accent-2">Add to weekly plan</span>
          </Link>

          <Link
            href="/profile/notifications"
            className="mt-4 flex items-center gap-3 rounded-3xl bg-primary/50 px-4 py-3 transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <SymbolView name="bell.fill" tintColor="#ff9100" size={18} />
            <span className="flex-1 font-sans-regular text-sm text-text-secondary">
              Get a reminder before every planned workout. <span className="font-sans-semibold text-text-primary">Notification settings</span>
            </span>
            <SymbolView name="chevron.right" tintColor="#717171" size={12} />
          </Link>
        </section>
      </div>
    </>
  );
}

function PlanChip({ item }: { item: WeeklyPlanItem }) {
  return (
    <Link
      href={`/profile/edit-workout-routine/plan?id=${encodeURIComponent(item.id)}`}
      className="flex items-center gap-2 rounded-2xl bg-primary/70 px-3 py-2 transition-transform duration-200 ease-ios active:scale-[0.98]"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-sans-semibold text-sm text-text-primary">{item.name}</span>
        <span className="block font-sans-regular text-xs text-text-secondary">
          {item.time} · {item.exercises.length} exercise{item.exercises.length === 1 ? "" : "s"}
        </span>
      </span>
      <SymbolView name="pencil" tintColor="#717171" size={13} />
    </Link>
  );
}
