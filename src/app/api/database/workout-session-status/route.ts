import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { readJson, withAuth } from "@/lib/with-auth";

// POST { _id, status } — "In progress" sets startedAt, anything else finishedAt
export const POST = withAuth(async (req, user) => {
  const { _id, status } = await readJson(req);
  if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
    return Response.json({ error: "Invalid session id" }, { status: 400 });
  }
  if (!status || typeof status !== "string") {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    const current = new Date();
    const update =
      status === "In progress"
        ? { $set: { status, startedAt: current } }
        : { $set: { status, finishedAt: current } };

    const result = await (await getDb())
      .collection("workoutSessions")
      .updateOne({ _id: new ObjectId(_id), userId: user.sub }, update);

    if (result.matchedCount === 0) {
      return Response.json(
        { error: "Session not found or not authorized" },
        { status: 404 },
      );
    }
    return Response.json({
      message: "Workout session status updated successfully!",
      current,
    });
  } catch (error) {
    console.error("Error changing workout session status:", error);
    return Response.json(
      { error: "Cannot change workout session status" },
      { status: 500 },
    );
  }
});
