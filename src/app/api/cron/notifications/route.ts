import type { NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { pushConfigured, sendPushToUser } from "@/lib/push";
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings, type WeeklyPlanItem } from "@/lib/types";
import { DEFAULT_TIMEZONE, materializeTodaysPlan } from "@/lib/weekly-plan";
import { isValidTimeZone, sessionStart, zonedDateKey, zonedParts } from "@/lib/zoned-time";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SUMMARY_WINDOW_MIN = 180; // don't send the morning summary hours late
const LATE_REMINDER_MIN = 10; // still remind if the cron ran a little after the start

const hhmm = (d: Date, tz: string) => {
  const p = zonedParts(d, tz);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
};

/**
 * Runs every few minutes (see README → Notifications):
 *  1. creates today's sessions from each user's weekly plan,
 *  2. sends the daily summary at the user's chosen time,
 *  3. reminds before each workout that hasn't started.
 * Protected by CRON_SECRET (Vercel Cron sends it as a Bearer token).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const stats = { users: 0, sessionsCreated: 0, summaries: 0, reminders: 0 };

  try {
    const db = await getDb();
    const subscribed: string[] = await db.collection("pushSubscriptions").distinct("userId");
    const users = await db
      .collection("users")
      .find(
        { $or: [{ "weeklyPlan.0": { $exists: true } }, { sub: { $in: subscribed } }] },
        { projection: { sub: 1, timezone: 1, weeklyPlan: 1, notificationSettings: 1, lastSummaryDate: 1 } },
      )
      .toArray();
    const canPush = pushConfigured();

    for (const user of users) {
      stats.users++;
      const userId = user.sub as string;
      const tz = isValidTimeZone(user.timezone) ? user.timezone : DEFAULT_TIMEZONE;
      stats.sessionsCreated += await materializeTodaysPlan(db, userId, user.weeklyPlan as WeeklyPlanItem[], tz, now);

      if (!canPush || !subscribed.includes(userId)) continue;
      const settings: NotificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS, ...(user.notificationSettings ?? {}) };
      const todayKey = zonedDateKey(now, tz);

      // Sessions around today, with their real start time in the user's zone
      const upcoming = (
        await db
          .collection("workoutSessions")
          .find({
            userId,
            status: { $ne: "Completed" },
            date: { $gte: new Date(now.getTime() - 2 * 86400e3).toISOString() },
          })
          .toArray()
      )
        .map((s) => ({ s, start: sessionStart(s.date, s.time, tz) }))
        .filter((x): x is { s: typeof x.s; start: Date } => x.start !== null)
        .sort((a, b) => a.start.getTime() - b.start.getTime());

      // 1) Daily summary
      if (settings.dailySummary && user.lastSummaryDate !== todayKey) {
        const local = zonedParts(now, tz);
        const [h, m] = settings.dailySummaryTime.split(":").map(Number);
        const minutesPast = local.hour * 60 + local.minute - (h * 60 + m);
        if (minutesPast >= 0) {
          await db.collection("users").updateOne({ sub: userId }, { $set: { lastSummaryDate: todayKey } });
          const today = upcoming.filter((x) => zonedDateKey(x.start, tz) === todayKey);
          if (minutesPast <= SUMMARY_WINDOW_MIN && today.length > 0) {
            await sendPushToUser(db, userId, {
              title: today.length === 1 ? "Today's workout" : `${today.length} workouts today`,
              body: today.map((x) => `${x.s.name} · ${hhmm(x.start, tz)}`).join("\n"),
              url: "/",
              tag: `summary-${todayKey}`,
            });
            stats.summaries++;
          }
        }
      }

      // 2) Reminders before each workout
      if (settings.workoutReminders) {
        const lead = settings.reminderLeadMinutes * 60e3;
        for (const { s, start } of upcoming) {
          if (s.status !== "Not started yet" || s.reminderSentAt) continue;
          const t = now.getTime();
          if (t < start.getTime() - lead || t > start.getTime() + LATE_REMINDER_MIN * 60e3) continue;
          await db.collection("workoutSessions").updateOne({ _id: s._id }, { $set: { reminderSentAt: now } });
          const minutes = Math.round((start.getTime() - t) / 60e3);
          const count = Array.isArray(s.exercises) ? s.exercises.length : 0;
          await sendPushToUser(db, userId, {
            title: minutes > 1 ? `${s.name} in ${minutes} min` : `${s.name} is starting`,
            body: `${count} exercise${count === 1 ? "" : "s"} at ${hhmm(start, tz)}. Let's go!`,
            url: `/${s._id}`,
            tag: `session-${s._id}`,
          });
          stats.reminders++;
        }
      }
    }
    return Response.json({ ok: true, ...stats });
  } catch (error) {
    console.error("Notification cron failed:", error);
    return Response.json({ error: "Cron failed" }, { status: 500 });
  }
}
