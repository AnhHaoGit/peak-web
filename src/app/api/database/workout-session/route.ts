import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { readJson, withAuth } from "@/lib/with-auth";

// GET /api/database/workout-session?id=...
export const GET = withAuth(async (req, user) => {
  const id = req.nextUrl.searchParams.get("id");
  if (!id || !ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid session id" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const result = await db
      .collection("workoutSessions")
      .findOne({ _id: new ObjectId(id), userId: user.sub });

    if (!result) {
      return Response.json(
        { error: "Session not found or not authorized" },
        { status: 404 },
      );
    }
    return Response.json(result);
  } catch (error) {
    console.error("Error fetching workout session:", error);
    return Response.json({ error: "Cannot fetch workout session" }, { status: 500 });
  }
});

// POST { updatedWorkoutSession } — saves sets, notes, techniques
export const POST = withAuth(async (req, user) => {
  const { updatedWorkoutSession } = await readJson(req);
  if (
    !updatedWorkoutSession ||
    typeof updatedWorkoutSession !== "object" ||
    !("_id" in updatedWorkoutSession)
  ) {
    return Response.json({ error: "Missing workout session data" }, { status: 400 });
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { _id, userId, ...sessionData } = updatedWorkoutSession as Record<string, unknown>;
  if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
    return Response.json({ error: "Invalid session id" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const result = await db
      .collection("workoutSessions")
      .updateOne({ _id: new ObjectId(_id), userId: user.sub }, { $set: sessionData });

    if (result.matchedCount === 0) {
      return Response.json(
        { error: "Session not found or not authorized" },
        { status: 404 },
      );
    }
    return Response.json({ message: "Save the session successfully!" });
  } catch (error) {
    console.error("Error saving workout session:", error);
    return Response.json({ error: "Cannot save workout session" }, { status: 500 });
  }
});
