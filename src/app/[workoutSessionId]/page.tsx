"use client";

import React from "react";
import { notFound, useParams } from "next/navigation";
import ExercisesPickerModal from "@/components/ExercisesPickerModal";
import { StackHeader } from "@/components/StackHeader";
import { Spinner } from "@/components/Spinner";
import { SymbolView } from "@/components/SymbolView";
import { statusTextClass } from "@/components/SessionCard";
import { BASE_URL } from "@/lib/constants";
import { EXERCISES } from "@/lib/exercises";
import showToast from "@/lib/toast";
import type { WorkoutExercise, WorkoutSession } from "@/lib/types";
import { useAuth } from "@/context/auth";
import { useWorkoutSessions } from "@/context/workout-sessions";

const formatDuration = (totalSeconds: number) => {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const p = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${p(h)}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
};

const TECHNIQUES = ["None", "Warm-up", "Failure"];
const techniqueClass = (t?: string) =>
  t === "Warm-up" ? "text-accent-2" : t === "Failure" ? "text-accent-1" : "text-text-primary";

export default function WorkoutSessionScreen() {
  const { workoutSessionId } = useParams<{ workoutSessionId: string }>();
  const { user, fetchWithAuth } = useAuth();
  const { updateWorkoutSessions } = useWorkoutSessions();
  const [session, setSession] = React.useState<WorkoutSession | undefined>();
  const [exerciseIndex, setExerciseIndex] = React.useState(0);
  const [isFetching, setIsFetching] = React.useState(true);
  const [isMissing, setIsMissing] = React.useState(false);
  const [isExerciseModalVisible, setExerciseModalVisible] = React.useState(false);
  const [draftValues, setDraftValues] = React.useState<Record<string, string>>({});
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);

  React.useEffect(() => {
    if (!user || !workoutSessionId) return;
    (async () => {
      try {
        const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-session?id=${workoutSessionId}`, { method: "GET" });
        if (res.ok) setSession(await res.json());
        else if (res.status === 404 || res.status === 400) setIsMissing(true);
        else throw new Error();
      } catch {
        showToast("errorToast", "Cannot load the selected workout session. Check your internet connection.");
      } finally {
        setIsFetching(false);
      }
    })();
  }, [fetchWithAuth, user, workoutSessionId]);

  React.useEffect(() => {
    if (session?.status !== "In progress" || !session.startedAt) return;
    const startedAtMs = new Date(session.startedAt).getTime();
    const update = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [session?.status, session?.startedAt]);

  if (isMissing) notFound();

  const patchCurrentExercise = (fn: (e: WorkoutExercise) => WorkoutExercise) =>
    setSession((prev) =>
      prev ? { ...prev, exercises: prev.exercises.map((e, i) => (i === exerciseIndex ? fn(e) : e)) } : prev,
    );

  const handleChangeStatus = async (status: "In progress" | "Completed") => {
    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-session-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: workoutSessionId, status }),
      });
      if (!res.ok) throw new Error();
      const { current } = await res.json();
      const patch = status === "In progress" ? { status, startedAt: current } : { status, finishedAt: current };
      setSession((prev) => (prev ? { ...prev, ...patch } : prev));
      updateWorkoutSessions(workoutSessionId, patch);
    } catch {
      showToast("errorToast", "Cannot change status of the workout session. Check your internet connection.");
    }
  };

  const draftKey = (setId: number, field: "weight" | "reps") => `${exerciseIndex}-${setId}-${field}`;
  const displayValue = (setId: number, field: "weight" | "reps", actual: number | null) => {
    const key = draftKey(setId, field);
    return draftValues[key] !== undefined ? draftValues[key] : (actual?.toString() ?? "");
  };

  const handleSetValueChange = (setId: number, field: "weight" | "reps", raw: string) => {
    const normalized = raw.replace(",", ".");
    const pattern = field === "reps" ? /^\d*$/ : /^\d*\.?\d*$/;
    if (!pattern.test(normalized)) return;
    setDraftValues((prev) => ({ ...prev, [draftKey(setId, field)]: normalized }));
    const isIntermediate = normalized === "" || normalized.endsWith(".");
    const num = normalized === "" ? null : Number(normalized);
    if (normalized === "" || (!isIntermediate && !Number.isNaN(num))) {
      patchCurrentExercise((e) => ({
        ...e,
        sets: e.sets.map((s) => (s.id === setId ? { ...s, [field]: num } : s)),
      }));
    }
  };

  const handleAddSet = () =>
    patchCurrentExercise((e) => {
      const last = e.sets[e.sets.length - 1];
      return { ...e, sets: [...e.sets, { id: last ? last.id + 1 : 1, weight: null, reps: null }] };
    });

  const handleDeleteSet = (setId: number) => {
    patchCurrentExercise((e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }));
    setDraftValues((prev) => {
      const next = { ...prev };
      delete next[draftKey(setId, "weight")];
      delete next[draftKey(setId, "reps")];
      return next;
    });
  };

  const handleSave = async () => {
    if (Object.values(draftValues).some((v) => v !== "" && v.endsWith("."))) {
      showToast("infoToast", "Please complete the decimal number before saving.");
      return;
    }
    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: workoutSessionId, updatedWorkoutSession: session }),
      });
      if (!res.ok) throw new Error();
      if (session) updateWorkoutSessions(workoutSessionId, session);
      showToast("successToast", "Save workout session successfully!");
    } catch {
      showToast("errorToast", "Cannot save your workout session. Check your internet connection.");
    }
  };

  const handleDeleteExercise = async (index: number) => {
    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-session-exercise`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: workoutSessionId, exerciseIndex: index }),
      });
      if (!res.ok) throw new Error();
      const response = await res.json();
      updateWorkoutSessions(workoutSessionId, response.session);
      if (session?.exercises.length && index === session.exercises.length - 1) {
        setExerciseIndex((prev) => Math.max(prev - 1, 0));
      }
      setSession(response.session);
    } catch {
      showToast("errorToast", "Cannot delete exercise. Check your internet connection.");
    }
  };

  const handleConfirmAddExercises = async (selectedIds: number[]) => {
    const existingIds = new Set(session?.exercises.map((e) => e.id));
    const chosen = EXERCISES.filter((e) => selectedIds.includes(e.id) && !existingIds.has(e.id)).map((e) => ({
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
    }));
    setExerciseModalVisible(false);
    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/workout-session-exercise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: workoutSessionId, exercises: chosen }),
      });
      if (!res.ok) throw new Error();
      const response = await res.json();
      setSession(response.session);
      updateWorkoutSessions(workoutSessionId, response.session);
    } catch {
      showToast("errorToast", "Cannot add exercises. Check your internet connection.");
    }
  };

  if (isFetching) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <StackHeader />
        <div className="flex min-h-[70dvh] items-center justify-center px-4">
          <p className="font-sans-regular text-xl text-text-primary">
            Cannot load the selected workout session. Check your internet connection.
          </p>
        </div>
      </>
    );
  }

  const completedDurationSeconds =
    session.status === "Completed" && session.startedAt && session.finishedAt
      ? Math.max(0, Math.floor((new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime()) / 1000))
      : null;
  const current = session.exercises[exerciseIndex];
  const isLast = exerciseIndex === session.exercises.length - 1;

  const exerciseMeta = (e: WorkoutExercise) => (
    <>
      {e.targetMuscle}
      {e.secondaryMuscles.length > 0 ? `, ${e.secondaryMuscles.join(", ")}` : ""}
      {"  "}• {e.type}
    </>
  );

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-background">
      <StackHeader />
      <div className="px-4 py-4" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 120px)" }}>
        {/* Header card */}
        <div className="mb-4 flex flex-row items-center justify-between rounded-3xl border-2 border-primary bg-background/80 p-5">
          <div className="flex-1 pr-3">
            <div className="flex flex-row flex-wrap items-center gap-2">
              <h1 className="font-sans-bold text-2xl text-text-primary">{session.name}</h1>
              <span
                className={`flex items-center justify-center rounded-full border px-3 py-1 ${
                  session.status === "Not started yet"
                    ? "border-accent-1 bg-accent-1/10"
                    : session.status === "In progress"
                      ? "border-accent-2 bg-accent-2/10"
                      : "border-accent-3 bg-accent-3/10"
                }`}
              >
                <span className={`font-sans-medium text-xs ${statusTextClass(session.status)}`}>
                  {session.status ?? "Not started yet"}
                </span>
              </span>
            </div>
            <div className="mt-2 flex flex-col gap-1">
              <div className="flex flex-row items-center gap-1">
                <SymbolView name="calendar" tintColor="#717171" size={12} />
                <span className="font-sans-regular text-sm text-text-secondary">
                  {new Date(session.date).toLocaleDateString()} • {new Date(session.time).toLocaleTimeString()}
                </span>
              </div>
              {session.status === "In progress" && (
                <div className="flex flex-row items-center gap-1">
                  <SymbolView name="stopwatch" tintColor="#717171" size={12} />
                  <span className="font-sans-regular text-sm text-text-secondary tabular-nums">{formatDuration(elapsedSeconds)}</span>
                </div>
              )}
              {completedDurationSeconds !== null && (
                <div className="flex flex-row items-center gap-1">
                  <SymbolView name="checkmark.circle" tintColor="#717171" size={12} />
                  <span className="font-sans-regular text-sm text-text-secondary">
                    Duration: {formatDuration(completedDurationSeconds)}
                  </span>
                </div>
              )}
            </div>
          </div>
          {session.status === "Not started yet" && (
            <button type="button" onClick={() => handleChangeStatus("In progress")} className="rounded-full bg-white px-5 py-3 active:opacity-70 transition-transform duration-200 ease-ios active:scale-95">
              <span className="font-sans-semibold text-lg text-black">Start</span>
            </button>
          )}
          {session.status === "In progress" && (
            <button type="button" onClick={() => handleChangeStatus("Completed")} className="rounded-full bg-white px-5 py-3 active:opacity-70 transition-transform duration-200 ease-ios active:scale-95">
              <span className="font-sans-semibold text-lg text-black">Finish</span>
            </button>
          )}
        </div>

        {/* Not started: list of exercises */}
        {session.status === "Not started yet" && session.exercises.length > 0 && (
          <div>
            <p className="mt-1 font-sans-regular text-lg text-text-secondary">All exercises ({session.exercises.length})</p>
            <div className="mt-2">
              {session.exercises.map((exercise, index) => (
                <div key={index} className="mb-3 flex flex-row items-center justify-between rounded-3xl border-2 border-primary bg-background/80 p-4">
                  <div className="flex flex-1 flex-row items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/20">
                      <span className="font-sans-semibold text-sm text-text-primary">{index + 1}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-sans-semibold text-lg text-text-primary">{exercise.name}</p>
                      <p className="font-sans-regular text-sm text-text-secondary">{exerciseMeta(exercise)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete exercise"
                    onClick={() => handleDeleteExercise(index)}
                    className="relative mr-2 flex items-center justify-center rounded-full border border-white p-1 after:absolute after:-inset-3"
                  >
                    <SymbolView name="multiply" size={10} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* In progress: one exercise at a time */}
        {session.status === "In progress" && current && (
          <div className="mb-3 flex flex-col items-center rounded-3xl border-2 border-primary bg-background/80 p-4">
            <div className="mb-8 flex w-full flex-row items-center justify-between">
              <div className="flex-1 pr-3">
                <p className="mb-1 font-sans-medium text-xs text-text-secondary">
                  Exercise {exerciseIndex + 1} of {session.exercises.length}
                </p>
                <p className="font-sans-bold text-xl text-text-primary">{current.name}</p>
              </div>
              <div className="flex flex-row items-center justify-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center">
                  <SymbolView name="line.3.horizontal" size={18} weight="bold" />
                </span>
                <button
                  type="button"
                  aria-label="Delete exercise"
                  onClick={() => handleDeleteExercise(exerciseIndex)}
                  className="flex h-8 w-8 items-center justify-center active:opacity-60 transition-transform duration-200 ease-ios active:scale-90"
                >
                  <SymbolView name="multiply" weight="bold" size={18} />
                </button>
              </div>
            </div>

            <div className="mb-5 flex w-full flex-col items-center">
              <div className="mb-3 flex w-full flex-row items-center px-1">
                <span className="flex-1 text-center font-sans-semibold text-xs text-text-secondary">SET</span>
                <span className="flex-1 text-center font-sans-semibold text-xs text-text-secondary">WEIGHT (KG)</span>
                <span className="flex-1 text-center font-sans-semibold text-xs text-text-secondary">REPS</span>
                <span className="w-8" />
              </div>

              <div className="max-h-50 w-full overflow-y-auto">
                {current.sets.map((set, idx) => (
                  <div key={set.id} className={`mb-2 flex flex-row items-center rounded-2xl px-1 py-2 ${idx % 2 === 0 ? "bg-white/5" : ""}`}>
                    <div className="flex flex-1 items-center justify-center">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20">
                        <span className="font-sans-semibold text-xs text-white">{idx + 1}</span>
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center">
                      <input
                        inputMode="decimal"
                        placeholder="0"
                        aria-label={`Set ${idx + 1} weight`}
                        value={displayValue(set.id, "weight", set.weight)}
                        onChange={(e) => handleSetValueChange(set.id, "weight", e.target.value)}
                        className="w-16 rounded-full border-2 border-primary bg-transparent py-2 text-center font-sans-medium text-text-primary outline-none placeholder:text-[#666]"
                      />
                    </div>
                    <div className="flex flex-1 items-center justify-center">
                      <input
                        inputMode="numeric"
                        placeholder="0"
                        aria-label={`Set ${idx + 1} reps`}
                        value={displayValue(set.id, "reps", set.reps)}
                        onChange={(e) => handleSetValueChange(set.id, "reps", e.target.value)}
                        className="w-16 rounded-full border-2 border-primary bg-transparent py-2 text-center font-sans-medium text-white outline-none placeholder:text-[#666]"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Delete set"
                      onClick={() => handleDeleteSet(set.id)}
                      className="flex w-8 items-center justify-center active:opacity-60 transition-transform duration-200 ease-ios active:scale-90"
                    >
                      <SymbolView name="trash" tintColor="#999" size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddSet}
                className="mt-3 flex w-[90%] flex-row items-center justify-center gap-2 rounded-full border-2 border-dashed border-primary py-3 active:bg-primary/10 transition-transform duration-200 ease-ios active:scale-[0.98]"
              >
                <SymbolView name="plus" size={12} />
                <span className="font-sans-semibold text-text-primary">Add new set</span>
              </button>
            </div>

            <div className="mb-5 flex w-[90%] flex-row items-center gap-4">
              <span className="font-sans-medium text-sm text-text-secondary">Technique</span>
              <div className="relative">
                <select
                  value={current.technique ?? "None"}
                  onChange={(e) => patchCurrentExercise((ex) => ({ ...ex, technique: e.target.value }))}
                  className={`appearance-none rounded-full border-2 border-primary bg-transparent py-2 pr-8 pl-3 font-sans-medium outline-none ${techniqueClass(current.technique)}`}
                  style={{ fontSize: 16 }}
                >
                  {TECHNIQUES.map((t) => (
                    <option key={t} value={t} className="bg-primary text-white">
                      {t}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
                  <SymbolView name="chevron.down" size={12} />
                </span>
              </div>
            </div>

            <div className="mb-6 w-[90%]">
              <p className="mb-2 font-sans-medium text-sm text-text-secondary">Note</p>
              <textarea
                rows={4}
                placeholder="Add some note about form, difficulty, etc."
                value={current.note ?? ""}
                onChange={(e) => patchCurrentExercise((ex) => ({ ...ex, note: e.target.value }))}
                className="min-h-20 w-full rounded-2xl border-2 border-primary bg-transparent p-3 text-white outline-none placeholder:text-[#666]"
              />
            </div>

            <div className="flex w-full flex-row items-center justify-between pt-2">
              <button
                type="button"
                disabled={exerciseIndex === 0}
                onClick={() => setExerciseIndex((p) => p - 1)}
                className="flex w-16 flex-row items-center gap-1 active:opacity-60 transition-transform duration-200 ease-ios active:scale-90"
              >
                <SymbolView name="chevron.left" tintColor={exerciseIndex === 0 ? "#717171" : "#ffffff"} size={12} weight="bold" />
                <span className={`font-sans-semibold ${exerciseIndex === 0 ? "text-text-secondary" : "text-text-primary"}`}>Back</span>
              </button>
              <button type="button" onClick={handleSave} className="rounded-full bg-white px-8 py-3 active:opacity-70 transition-transform duration-200 ease-ios active:scale-95">
                <span className="font-sans-semibold text-base text-black">Save</span>
              </button>
              <button
                type="button"
                disabled={isLast}
                onClick={() => setExerciseIndex((p) => p + 1)}
                className="flex w-16 flex-row items-center justify-end gap-1 active:opacity-60 transition-transform duration-200 ease-ios active:scale-90"
              >
                <span className={`font-sans-semibold ${isLast ? "text-text-secondary" : "text-text-primary"}`}>Next</span>
                <SymbolView name="chevron.right" tintColor={isLast ? "#717171" : "#ffffff"} size={12} weight="bold" />
              </button>
            </div>
          </div>
        )}

        {/* Completed: read-only summary */}
        {session.status === "Completed" && session.exercises.length > 0 && (
          <div>
            <p className="mt-1 font-sans-regular text-lg text-text-secondary">All exercises ({session.exercises.length})</p>
            <div className="mt-2">
              {session.exercises.map((exercise) => (
                <div key={exercise.id} className="mb-3 rounded-3xl border-2 border-primary bg-background/80 p-4">
                  <div className="mb-4 flex flex-row items-center justify-between">
                    <div className="flex flex-1 flex-row items-center gap-2">
                      <SymbolView name="checkmark.circle.fill" tintColor="#58c5cc" size={18} />
                      <p className="flex-1 font-sans-bold text-xl text-text-primary">{exercise.name}</p>
                    </div>
                    {exercise.technique && exercise.technique !== "None" && (
                      <span className="rounded-full border border-primary bg-primary/10 px-3 py-1">
                        <span className={`font-sans-medium text-xs ${techniqueClass(exercise.technique)}`}>{exercise.technique}</span>
                      </span>
                    )}
                  </div>
                  <p className="mb-3 font-sans-regular text-sm text-text-secondary">{exerciseMeta(exercise)}</p>
                  <div className="mb-2 flex w-full flex-col items-center">
                    <div className="mb-3 flex w-full flex-row items-center">
                      <span className="flex-1 text-center font-sans-semibold text-text-secondary">Set</span>
                      <span className="flex-1 text-center font-sans-semibold text-text-secondary">Weight (kg)</span>
                      <span className="flex-1 text-center font-sans-semibold text-text-secondary">Reps</span>
                    </div>
                    {exercise.sets.map((set, idx) => (
                      <div key={set.id} className="mb-2 flex w-full flex-row items-center">
                        <span className="flex-1 text-center text-white">{idx + 1}</span>
                        <span className="flex-1 text-center text-text-primary">{set.weight ?? "-"}</span>
                        <span className="flex-1 text-center text-white">{set.reps ?? "-"}</span>
                      </div>
                    ))}
                  </div>
                  {exercise.note ? (
                    <div className="mt-2 w-full rounded-2xl border-2 border-primary p-3">
                      <p className="mb-1 font-sans-semibold text-xs text-text-secondary">Note</p>
                      <p className="font-sans-regular text-white">{exercise.note}</p>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {session.exercises.length === 0 && (
          <div className="mb-3 flex flex-col items-center rounded-3xl border-2 border-dashed border-primary bg-background/70 p-6">
            <SymbolView name="dumbbell" tintColor="#666" size={28} />
            <p className="mt-3 text-center font-sans-regular text-text-secondary">
              No exercises in this workout session. Add one with the button below.
            </p>
          </div>
        )}

        {session.status !== "Completed" && (
          <button
            type="button"
            onClick={() => setExerciseModalVisible(true)}
            className="flex w-full flex-row items-center justify-center gap-1 rounded-full bg-primary py-2"
          >
            <SymbolView name="plus" tintColor="#717171" size={10} />
            <span className="font-sans-semibold text-text-secondary">Add new exercise</span>
          </button>
        )}

        <ExercisesPickerModal
          visible={isExerciseModalVisible}
          onClose={() => setExerciseModalVisible(false)}
          existingExerciseIds={session.exercises.map((e) => e.id)}
          onConfirm={handleConfirmAddExercises}
        />
      </div>
    </div>
  );
}
