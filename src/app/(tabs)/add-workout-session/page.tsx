"use client";

import React from "react";
import { useRouter } from "next/navigation";
import ExercisesPickerModal from "@/components/ExercisesPickerModal";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { BASE_URL, suggestedNames } from "@/lib/constants";
import { EXERCISES } from "@/lib/exercises";
import showToast from "@/lib/toast";
import type { WorkoutExercise } from "@/lib/types";
import { useAuth } from "@/context/auth";
import { useWorkoutSessions } from "@/context/workout-sessions";

const pad = (n: number) => String(n).padStart(2, "0");
const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export default function AddWorkoutSession() {
  const { fetchWithAuth } = useAuth();
  const router = useRouter();
  const { addWorkoutSession } = useWorkoutSessions();
  const [step, setStep] = React.useState(1);
  const [title, setTitle] = React.useState("");
  const [selectedExercises, setSelectedExercises] = React.useState<WorkoutExercise[]>([]);
  const [isExerciseModalVisible, setExerciseModalVisible] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [date, setDate] = React.useState(() => new Date());
  const [time, setTime] = React.useState(() => {
    const t = new Date();
    t.setHours(7, 0, 0, 0); // same default as the iOS app (00:00 UTC = 07:00 in VN)
    return t;
  });

  const handleConfirmExercises = React.useCallback((selectedIds: number[]) => {
    const chosen: WorkoutExercise[] = EXERCISES.filter((e) => selectedIds.includes(e.id)).map((e) => ({
      id: e.id,
      name: e.name,
      targetMuscle: e.targetMuscle,
      secondaryMuscles: e.secondaryMuscles,
      equipment: e.equipment,
      type: e.type,
      sets: [
        { id: 1, weight: null, reps: null },
        { id: 2, weight: null, reps: null },
        { id: 3, weight: null, reps: null },
      ],
      img: e.img,
      technique: "None",
    }));
    setSelectedExercises((current) => {
      const existingIds = new Set(current.map((e) => e.id));
      return [...current, ...chosen.filter((e) => !existingIds.has(e.id))];
    });
    setExerciseModalVisible(false);
  }, []);

  const handleStepOneNext = () => {
    if (!title.trim()) {
      showToast("infoToast", "Please select a name for your workout session.");
      return;
    }
    setStep(2);
  };

  const handleStepTwoNext = () => {
    const selected = new Date(date.getFullYear(), date.getMonth(), date.getDate(), time.getHours(), time.getMinutes());
    if (selected < new Date(Date.now() + 60_000)) {
      showToast("infoToast", "Please choose a date and time at least 1 minute in the future.");
      return;
    }
    setStep(3);
  };

  const handleSubmit = async () => {
    if (selectedExercises.length === 0) {
      showToast("infoToast", "Please add at least one exercise.");
      return;
    }
    setIsSaving(true);
    const session = {
      _id: null,
      name: title.trim(),
      date,
      time,
      exercises: selectedExercises,
      createdAt: new Date(),
      status: "Not started yet",
    };
    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(session),
      });
      if (!res.ok) throw new Error();
      addWorkoutSession(await res.json());
      showToast("successToast", "Workout session created successfully.");
      router.replace("/");
    } catch (error) {
      console.error("Failed to create workout session", error);
      showToast("errorToast", "Something went wrong while saving your workout session.");
      setIsSaving(false);
    }
  };

  const backButton = (to: number) => (
    <button type="button" onClick={() => setStep(to)} className="rounded-full border border-primary px-5 py-3">
      <span className="font-sans-semibold text-base text-text-primary">Back</span>
    </button>
  );

  return (
    <>
      <StackHeader fallback="/" />
      <div className="pb-tabbar px-4 py-4">
        <h1 className="mb-2 font-sans-bold text-3xl text-text-primary">Create workout session</h1>
        <p className="mb-4 font-sans-regular text-base text-text-secondary">Step {step} of 3</p>

        {step === 1 && (
          <div>
            <p className="mb-2 font-sans-semibold text-lg text-text-primary">Name your workout session</p>
            <div className="mt-2 flex flex-row flex-wrap">
              {suggestedNames.map((name) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => setTitle(name)}
                  className={`mr-2 mb-2 rounded-full border px-3 py-2 ${name === title ? "border-accent-2" : "border-primary"}`}
                >
                  <span className={`font-sans-medium text-sm ${name === title ? "text-accent-2" : "text-text-primary"}`}>
                    {name}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-6 flex flex-row justify-end">
              <button type="button" onClick={handleStepOneNext} className="rounded-full bg-accent-2 px-5 py-3">
                <span className="font-sans-semibold text-base text-background">Next</span>
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="mb-2 font-sans-semibold text-lg text-text-primary">Pick a date and time</p>
            <div className="flex flex-col justify-between gap-10">
              <div className="mt-2 flex flex-row items-center gap-2">
                <input
                  type="date"
                  value={toDateInput(date)}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const [y, m, d] = e.target.value.split("-").map(Number);
                    const next = new Date(date);
                    next.setFullYear(y, m - 1, d);
                    setDate(next);
                  }}
                  className="rounded-lg bg-primary px-3 py-1.5 text-text-primary [color-scheme:dark]"
                />
                <input
                  type="time"
                  step={900}
                  value={toTimeInput(time)}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const [h, min] = e.target.value.split(":").map(Number);
                    const next = new Date(time);
                    next.setHours(h, min, 0, 0);
                    setTime(next);
                  }}
                  className="rounded-lg bg-primary px-3 py-1.5 text-text-primary [color-scheme:dark]"
                />
              </div>
              <p className="font-sans-regular text-text-primary">
                Your workout session will start on {date.toLocaleDateString()} at {time.toLocaleTimeString()}
              </p>
            </div>
            <div className="mt-6 flex flex-row justify-between">
              {backButton(1)}
              <button type="button" onClick={handleStepTwoNext} className="rounded-full bg-accent-2 px-5 py-3">
                <span className="font-sans-semibold text-base text-background">Next</span>
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <p className="mb-2 font-sans-semibold text-lg text-text-primary">Add exercises</p>
            <button
              type="button"
              onClick={() => setExerciseModalVisible(true)}
              className="mb-4 w-full rounded-2xl border border-primary bg-background px-4 py-3 text-left"
            >
              <span className="font-sans-semibold text-base text-text-primary">+ Add exercise</span>
            </button>

            {selectedExercises.length > 0 ? (
              <div className="mb-4">
                {selectedExercises.map((exercise) => (
                  <div
                    key={exercise.id}
                    className="mb-3 flex flex-row items-center justify-between gap-3 rounded-2xl border border-primary bg-background/90 px-3 py-3"
                  >
                    <div className="flex flex-1 flex-row items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={exercise.img} alt="" className="h-15 w-15 shrink-0 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="font-sans-semibold text-lg text-text-primary">{exercise.name}</p>
                        <p className="font-sans-regular text-sm text-text-secondary">
                          {exercise.targetMuscle}
                          {exercise.secondaryMuscles.length > 0 ? `, ${exercise.secondaryMuscles.join(", ")}` : ""}
                          {"  "}• {exercise.type}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove exercise"
                      onClick={() => setSelectedExercises((cur) => cur.filter((e) => e.id !== exercise.id))}
                      className="relative mr-2 flex items-center justify-center rounded-full border border-white p-1 after:absolute after:-inset-3"
                    >
                      <SymbolView name="multiply" size={10} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mb-4 font-sans-regular text-sm text-text-secondary">No exercises added yet.</p>
            )}

            <div className="mt-6 flex flex-row justify-between">
              {backButton(2)}
              <button type="button" onClick={handleSubmit} disabled={isSaving} className="rounded-full bg-accent-2 px-5 py-3">
                <span className="font-sans-semibold text-base text-background">{isSaving ? "Saving..." : "Done"}</span>
              </button>
            </div>

            <ExercisesPickerModal
              visible={isExerciseModalVisible}
              onClose={() => setExerciseModalVisible(false)}
              existingExerciseIds={selectedExercises.map((e) => e.id)}
              onConfirm={handleConfirmExercises}
            />
          </div>
        )}
      </div>
    </>
  );
}
