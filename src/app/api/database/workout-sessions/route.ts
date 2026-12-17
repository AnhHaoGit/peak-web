import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { materializeTodaysPlan } from "@/lib/weekly-plan";
import { readJson, withAuth } from "@/lib/with-auth";
import { isValidTimeZone } from "@/lib/zoned-time";

export const GET = withAuth(async (req, user) => {
  try {
    const db = await getDb();
    // The web app sends its timezone: create today's weekly-plan sessions first.
    const tz = req.nextUrl.searchParams.get("tz");
    if (isValidTimeZone(tz)) {
      const doc = await db.collection("users").findOne({ sub: user.sub }, { projection: { weeklyPlan: 1, timezone: 1 } });
      if (doc && doc.timezone !== tz) await db.collection("users").updateOne({ sub: user.sub }, { $set: { timezone: tz } });
      await materializeTodaysPlan(db, user.sub, doc?.weeklyPlan, tz);
    }
    const sessions = await db
      .collection("workoutSessions")
      .find({ userId: user.sub })
      .sort({ createdAt: -1 })
      .toArray();
    return Response.json(sessions);
  } catch (error) {
    console.error("Error fetching workout sessions:", error);
    return Response.json({ error: "Cannot fetch workout sessions" }, { status: 500 });
  }
});

export const POST = withAuth(async (req, user) => {
  const body = await readJson(req);
  if (Object.keys(body).length === 0) {
    return Response.json({ error: "Invalid session payload" }, { status: 400 });
  }

  try {
    const db = await getDb();
    // The client sends `_id: null` (like the iOS app); let MongoDB assign it.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { _id, ...rest } = body;
    const session = {
      ...rest,
      userId: user.sub,
      createdAt: body.createdAt ? new Date(body.createdAt as string) : new Date(),
    };
    const insertResult = await db.collection("workoutSessions").insertOne(session);
    return Response.json({ ...session, _id: insertResult.insertedId }, { status: 201 });
  } catch (error) {
    console.error("Error creating workout session:", error);
    return Response.json({ error: "Cannot create workout session" }, { status: 500 });
  }
});

export const DELETE = withAuth(async (req, user) => {
  const { _id } = await readJson(req);
  if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
    return Response.json({ error: "Invalid session id" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const result = await db
      .collection("workoutSessions")
      .deleteOne({ _id: new ObjectId(_id), userId: user.sub });

    if (result.deletedCount === 0) {
      return Response.json(
        { error: "Session not found or not authorized" },
        { status: 404 },
      );
    }
    return Response.json({ success: true, _id });
  } catch (error) {
    console.error("Error deleting workout session:", error);
    return Response.json({ error: "Cannot delete workout session" }, { status: 500 });
  }
});
