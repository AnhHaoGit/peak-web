import "server-only";
import type { Db } from "mongodb";
import type { WeeklyPlanItem, WorkoutExercise } from "./types";
import { zonedDateKey, zonedParts, zonedToUtc } from "./zoned-time";

export const DEFAULT_TIMEZONE = "Asia/Ho_Chi_Minh";
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Validates and normalizes a weekly plan sent by the client. */
export function parseWeeklyPlan(input: unknown): WeeklyPlanItem[] | null {
  if (!Array.isArray(input) || input.length > 50) return null;
  const out: WeeklyPlanItem[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return null;
    const item = raw as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name.trim().slice(0, 80) : "";
    const days = Array.isArray(item.days)
      ? [...new Set(item.days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
      : [];
    const time = typeof item.time === "string" && TIME_RE.test(item.time) ? item.time : null;
    const id = typeof item.id === "string" && item.id.length <= 64 ? item.id : null;
    const exercises = Array.isArray(item.exercises) ? (item.exercises as WorkoutExercise[]).slice(0, 40) : [];
    if (!name || days.length === 0 || !time || !id) return null;
    out.push({ id, name, days, time, exercises });
  }
  return out;
}

const freshSets = (ex: WorkoutExercise): WorkoutExercise => ({
  ...ex,
  sets: (ex.sets?.length ? ex.sets : [1, 2, 3].map((id) => ({ id, reps: null, weight: null }))).map((s, i) => ({
    id: i + 1,
    reps: null,
    weight: null,
  })),
});

/**
 * Turns today's weekly-plan items into real workout sessions (once per item
 * per day), so they show up in "Today's workout" on the web and in the iOS app.
 * Returns how many sessions were created.
 */
export async function materializeTodaysPlan(
  db: Db,
  userId: string,
  plan: WeeklyPlanItem[] | undefined,
  timeZone: string,
  now = new Date(),
) {
  if (!plan?.length) return 0;
  const today = zonedParts(now, timeZone);
  const planDate = zonedDateKey(now, timeZone);
  let created = 0;

  for (const item of plan) {
    if (!item.days.includes(today.weekday)) continue;
    const [h, m] = item.time.split(":").map(Number);
    const start = zonedToUtc(today.year, today.month, today.day, h, m, timeZone).toISOString();
    const result = await db.collection("workoutSessions").updateOne(
      { userId, planItemId: item.id, planDate },
      {
        $setOnInsert: {
          userId,
          planItemId: item.id,
          planDate,
          name: item.name,
          date: start,
          time: start,
          exercises: item.exercises.map(freshSets),
          createdAt: new Date(),
          status: "Not started yet",
        },
      },
      { upsert: true },
    );
    if (result.upsertedCount) created++;
  }
  return created;
}
