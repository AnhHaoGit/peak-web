"use client";

import * as React from "react";
import type { WorkoutSession } from "@/lib/types";

type WorkoutSessionsContextValue = {
  workoutSessions: WorkoutSession[];
  saveWorkoutSessions: (data: WorkoutSession[]) => void;
  updateWorkoutSessions: (_id: string, data: Partial<WorkoutSession>) => void;
  addWorkoutSession: (data: WorkoutSession) => void;
  deleteWorkoutSession: (_id: string) => void;
};

const noop = () => {};
const WorkoutSessionsContext = React.createContext<WorkoutSessionsContextValue>({
  workoutSessions: [],
  saveWorkoutSessions: noop,
  updateWorkoutSessions: noop,
  addWorkoutSession: noop,
  deleteWorkoutSession: noop,
});

export const WorkoutSessionsProvider = ({ children }: { children: React.ReactNode }) => {
  const [workoutSessions, setWorkoutSessions] = React.useState<WorkoutSession[]>([]);

  const value = React.useMemo(
    () => ({
      workoutSessions,
      saveWorkoutSessions: (data: WorkoutSession[]) => setWorkoutSessions(data),
      updateWorkoutSessions: (_id: string, data: Partial<WorkoutSession>) =>
        setWorkoutSessions((prev) =>
          prev.map((s) => (s._id === _id ? { ...s, ...data } : s)),
        ),
      addWorkoutSession: (data: WorkoutSession) =>
        setWorkoutSessions((prev) => [...prev, data]),
      deleteWorkoutSession: (_id: string) =>
        setWorkoutSessions((prev) => prev.filter((s) => s._id !== _id)),
    }),
    [workoutSessions],
  );

  return (
    <WorkoutSessionsContext.Provider value={value}>{children}</WorkoutSessionsContext.Provider>
  );
};

export const useWorkoutSessions = () => React.useContext(WorkoutSessionsContext);
