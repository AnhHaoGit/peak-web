"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ExercisesPickerModal from "@/components/ExercisesPickerModal";
import { inputClass, PrimaryButton } from "@/components/Sheet";
import { Spinner } from "@/components/Spinner";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { useAuth } from "@/context/auth";
import { useUserData } from "@/hooks/use-user-data";
import { BASE_URL, suggestedNames } from "@/lib/constants";
import showToast from "@/lib/toast";
import type { WeeklyPlanItem, WorkoutExercise } from "@/lib/types";
import { toWorkoutExercises, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/workout-exercises";
import { useWorkoutSessions } from "@/context/workout-sessions";

const QUICK_DAYS: { label: string; days: number[] }[] = [
  { label: "Weekdays", days: [0, 1, 2, 3, 4] },
  { label: "Mon · Wed · Fri", days: [0, 2, 4] },
  { label: "Tue · Thu · Sat", days: [1, 3, 5] },
  { label: "Weekend", days: [5, 6] },
  { label: "Every day", days: [0, 1, 2, 3, 4, 5, 6] },
];

export default function PlanItemPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <PlanItemEditor />
    </React.Suspense>
  );
}

function PlanItemEditor() {
  const id = useSearchParams().get("id");
  const { userData } = useUserData();
  if (!userData) {
    return (
      <>
        <StackHeader fallback="/profile/edit-workout-routine" />
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </>
    );
  }
  const existing = id ? (userData.weeklyPlan ?? []).find((p) => p.id === id) : undefined;
  return <Editor key={id ?? "new"} existing={existing} plan={userData.weeklyPlan ?? []} />;
}

function Editor({ existing, plan }: { existing?: WeeklyPlanItem; plan: WeeklyPlanItem[] }) {
  const router = useRouter();
  const { fetchWithAuth } = useAuth();
  const { updateUserData } = useUserData();
  const { saveWorkoutSessions } = useWorkoutSessions();
  const [name, setName] = React.useState(existing?.name ?? "");
  const [days, setDays] = React.useState<number[]>(existing?.days ?? []);
  const [time, setTime] = React.useState(existing?.time ?? "18:00");
  const [exercises, setExercises] = React.useState<WorkoutExercise[]>(existing?.exercises ?? []);
  const [picker, setPicker] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  const persist = async (next: WeeklyPlanItem[], message: string) => {
    setSaving(true);
    try {
      const r = await fetchWithAuth(`${BASE_URL}/api/database/weekly-plan`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weeklyPlan: next }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error);
      updateUserData({ weeklyPlan: body.weeklyPlan });
      // today's planned session may have just been created: reload sessions next time Home opens
      if (body.created) saveWorkoutSessions([]);
      showToast("successToast", message);
      router.back();
    } catch {
      showToast("errorToast", "Cannot save your weekly plan. Try again later.");
      setSaving(false);
    }
  };

  const save = () => {
    if (!name.trim()) return showToast("infoToast", "Give this workout a name.");
    if (days.length === 0) return showToast("infoToast", "Pick at least one day of the week.");
    if (exercises.length === 0) return showToast("infoToast", "Add at least one exercise.");
    const item: WeeklyPlanItem = {
      id: existing?.id ?? crypto.randomUUID(),
      name: name.trim(),
      days,
      time,
      exercises,
    };
    const next = existing ? plan.map((p) => (p.id === existing.id ? item : p)) : [...plan, item];
    persist(next, existing ? "Weekly plan updated." : "Added to your weekly plan.");
  };

  const remove = () => {
    if (!existing) return;
    if (!window.confirm(`Remove "${existing.name}" from your weekly plan?`)) return;
    persist(
      plan.filter((p) => p.id !== existing.id),
      "Removed from your weekly plan.",
    );
  };

  return (
    <>
      <StackHeader fallback="/profile/edit-workout-routine" />
      <div className="pb-tabbar px-4">
        <h1 className="animate-fade-up font-sans-heavy text-3xl text-text-primary">
          {existing ? "Edit planned workout" : "New planned workout"}
        </h1>
        <p className="mt-1 mb-6 animate-fade-up font-sans-regular text-sm text-text-secondary">
          It repeats every week on the days you pick.
        </p>

        <Section title="Name" index={1}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Push Day" maxLength={80} className={inputClass} />
          <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4">
            {suggestedNames.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setName(n)}
                className={`pressable shrink-0 rounded-full border px-3 py-1.5 font-sans-medium text-xs ${
                  n === name ? "border-accent-2 bg-accent-2/15 text-accent-2" : "border-primary text-text-primary"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Repeat on" index={2}>
          <div className="flex justify-between">
            {WEEKDAYS_SHORT.map((label, d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-label={WEEKDAYS[d]}
                  aria-pressed={on}
                  onClick={() => toggleDay(d)}
                  className={`flex size-11 items-center justify-center rounded-full font-sans-bold text-sm transition-all duration-300 ease-spring active:scale-90 ${
                    on ? "scale-105 bg-accent-2 text-background" : "bg-primary text-text-primary"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            {QUICK_DAYS.map((q) => {
              const active = q.days.length === days.length && q.days.every((d) => days.includes(d));
              return (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => setDays(q.days)}
                  className={`pressable shrink-0 rounded-full border px-3 py-1.5 font-sans-medium text-xs ${
                    active ? "border-white bg-white text-background" : "border-primary text-text-primary"
                  }`}
                >
                  {q.label}
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="Time" index={3}>
          <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} className={`${inputClass} [color-scheme:dark]`} />
        </Section>

        <Section title={`Exercises${exercises.length ? ` (${exercises.length})` : ""}`} index={4}>
          <div className="flex flex-col gap-2">
            {exercises.map((ex, i) => (
              <div key={ex.id} className="flex animate-fade-up items-center gap-3 rounded-2xl border border-primary bg-primary/40 p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {ex.img && <img src={ex.img} alt="" className="size-11 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans-semibold text-sm text-text-primary">
                    {i + 1}. {ex.name}
                  </p>
                  <p className="truncate font-sans-regular text-xs text-text-secondary">{ex.targetMuscle}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${ex.name}`}
                  onClick={() => setExercises((cur) => cur.filter((e) => e.id !== ex.id))}
                  className="relative mr-1 flex items-center justify-center rounded-full border border-white p-1 transition-transform after:absolute after:-inset-3 active:scale-75"
                >
                  <SymbolView name="multiply" size={10} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setPicker(true)}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary py-3 transition-transform duration-200 ease-ios active:scale-[0.98]"
            >
              <SymbolView name="plus" weight="bold" size={13} />
              <span className="font-sans-semibold text-sm text-text-primary">Add exercises</span>
            </button>
          </div>
        </Section>

        <div className="mt-8 flex flex-col gap-3">
          <PrimaryButton onClick={save} disabled={saving}>
            {saving ? "Saving..." : existing ? "Save changes" : "Add to weekly plan"}
          </PrimaryButton>
          {existing && (
            <button type="button" onClick={remove} disabled={saving} className="pressable py-2 font-sans-semibold text-base text-accent-1">
              Remove from plan
            </button>
          )}
        </div>
      </div>

      <ExercisesPickerModal
        visible={picker}
        onClose={() => setPicker(false)}
        existingExerciseIds={exercises.map((e) => e.id)}
        onConfirm={(ids) => {
          setExercises((cur) => {
            const have = new Set(cur.map((e) => e.id));
            return [...cur, ...toWorkoutExercises(ids).filter((e) => !have.has(e.id))];
          });
          setPicker(false);
        }}
      />
    </>
  );
}

function Section({ title, index, children }: { title: string; index: number; children: React.ReactNode }) {
  return (
    <section className="stagger mb-6 animate-fade-up" style={{ "--i": index } as React.CSSProperties}>
      <h2 className="mb-2 font-sans-bold text-sm text-text-secondary">{title}</h2>
      {children}
    </section>
  );
}
