import { EXERCISES } from "./exercises";
import type { WorkoutExercise } from "./types";

/** Library exercises → session exercises with 3 empty sets (same shape as the iOS app). */
export function toWorkoutExercises(ids: number[]): WorkoutExercise[] {
  return EXERCISES.filter((e) => ids.includes(e.id)).map((e) => ({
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
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const WEEKDAYS_SHORT = ["M", "T", "W", "T", "F", "S", "S"];

/** 0 = Monday … 6 = Sunday, for the device's local today */
export const todayWeekday = () => (new Date().getDay() + 6) % 7;
