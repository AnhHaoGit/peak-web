import { getDb } from "@/lib/db";
import formatDate from "@/lib/format-date";
import { readExerciseId } from "@/lib/statistics";
import { withAuth } from "@/lib/with-auth";

// GET ?exerciseId= — total reps of that exercise per completed session
export const GET = withAuth(async (req, user) => {
  const exerciseId = readExerciseId(req);
  if (exerciseId instanceof Response) return exerciseId;

  try {
    const result = await (await getDb())
      .collection("workoutSessions")
      .aggregate([
        { $match: { userId: user.sub, status: "Completed", "exercises.id": exerciseId } },
        { $unwind: "$exercises" },
        { $match: { "exercises.id": exerciseId } },
        { $unwind: "$exercises.sets" },
        {
          $group: {
            _id: "$_id",
            date: { $first: "$date" },
            time: { $first: "$time" },
            totalReps: {
              $sum: {
                $cond: [{ $ne: ["$exercises.sets.reps", null] }, "$exercises.sets.reps", 0],
              },
            },
          },
        },
        { $sort: { date: 1, time: 1 } },
      ])
      .toArray();

    return Response.json(
      result.map((session) => ({
        label: formatDate(session.date),
        value: session.totalReps,
      })),
    );
  } catch (error) {
    console.error("Error fetching reps statistics:", error);
    return Response.json({ error: "Cannot fetch reps statistics" }, { status: 500 });
  }
});
