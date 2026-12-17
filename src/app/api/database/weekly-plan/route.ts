import { getDb } from "@/lib/db";
import { DEFAULT_TIMEZONE, materializeTodaysPlan, parseWeeklyPlan } from "@/lib/weekly-plan";
import { readJson, withAuth } from "@/lib/with-auth";

export const GET = withAuth(async (_req, user) => {
  try {
    const db = await getDb();
    const doc = await db.collection("users").findOne({ sub: user.sub }, { projection: { weeklyPlan: 1 } });
    return Response.json(doc?.weeklyPlan ?? []);
  } catch (error) {
    console.error("Error fetching weekly plan:", error);
    return Response.json({ error: "Cannot fetch weekly plan" }, { status: 500 });
  }
});

/** Replaces the whole weekly plan; today's planned workouts are created right away. */
export const PUT = withAuth(async (req, user) => {
  const body = await readJson(req);
  const weeklyPlan = parseWeeklyPlan(body.weeklyPlan);
  if (!weeklyPlan) return Response.json({ error: "Invalid weekly plan" }, { status: 400 });
  try {
    const db = await getDb();
    const doc = await db
      .collection("users")
      .findOneAndUpdate({ sub: user.sub }, { $set: { weeklyPlan } }, { returnDocument: "after" });
    if (!doc) return Response.json({ error: "User not found" }, { status: 404 });
    const created = await materializeTodaysPlan(db, user.sub, weeklyPlan, doc.timezone || DEFAULT_TIMEZONE);
    return Response.json({ weeklyPlan, created });
  } catch (error) {
    console.error("Error saving weekly plan:", error);
    return Response.json({ error: "Cannot save weekly plan" }, { status: 500 });
  }
});
