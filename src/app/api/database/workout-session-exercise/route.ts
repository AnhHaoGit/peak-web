import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { readJson, withAuth } from "@/lib/with-auth";

// DELETE { _id, exerciseIndex } — removes one exercise from a session
export const DELETE = withAuth(async (req, user) => {
  const { _id, exerciseIndex } = await readJson(req);
  if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
    return Response.json({ error: "Invalid session id" }, { status: 400 });
  }
  if (typeof exerciseIndex !== "number" || !Number.isInteger(exerciseIndex) || exerciseIndex < 0) {
    return Response.json({ error: "Invalid exercise index" }, { status: 400 });
  }

  try {
    const sessions = (await getDb()).collection("workoutSessions");
    const filter = { _id: new ObjectId(_id), userId: user.sub };
    const session = await sessions.findOne(filter);
    if (!session) {
      return Response.json({ error: "Workout session not found." }, { status: 404 });
    }
    if (!Array.isArray(session.exercises) || exerciseIndex >= session.exercises.length) {
      return Response.json({ error: "Exercise index out of range" }, { status: 400 });
    }

    const exercises = session.exercises.filter((_: unknown, i: number) => i !== exerciseIndex);
    const result = await sessions.findOneAndUpdate(
      filter,
      { $set: { exercises } },
      { returnDocument: "after" },
    );
    if (!result) {
      return Response.json(
        { error: "Workout session not found after update." },
        { status: 404 },
      );
    }
    return Response.json({ message: "Delete exercise successfully!", session: result });
  } catch (error) {
    console.error("Error deleting exercise:", error);
    return Response.json({ error: "Cannot delete exercise." }, { status: 500 });
  }
});

// POST { _id, exercises } — appends exercises to a session
export const POST = withAuth(async (req, user) => {
  const { _id, exercises } = await readJson(req);
  if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
    return Response.json({ error: "Invalid session id" }, { status: 400 });
  }
  if (!Array.isArray(exercises)) {
    return Response.json({ error: "Invalid exercises payload" }, { status: 400 });
  }

  try {
    const sessions = (await getDb()).collection("workoutSessions");
    const filter = { _id: new ObjectId(_id), userId: user.sub };
    const session = await sessions.findOne(filter);
    if (!session) {
      return Response.json({ error: "Workout session not found." }, { status: 404 });
    }

    const result = await sessions.findOneAndUpdate(
      filter,
      { $set: { exercises: [...(session.exercises ?? []), ...exercises] } },
      { returnDocument: "after" },
    );
    return Response.json({ message: "Add exercises successfully!", session: result });
  } catch (error) {
    console.error("Error adding exercises:", error);
    return Response.json({ error: "Cannot add exercises." }, { status: 500 });
  }
});
