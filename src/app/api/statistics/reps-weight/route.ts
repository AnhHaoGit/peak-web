import { getDb } from "@/lib/db";
import formatDate from "@/lib/format-date";
import { readExerciseId } from "@/lib/statistics";
import { withAuth } from "@/lib/with-auth";

type StoredSet = { weight?: unknown; reps?: unknown };

const estimateOneRepMax = (weight: number, reps: number) =>
  Math.round(weight * (1 + reps / 30) * 100) / 100;

// GET ?exerciseId= — one line per set number: estimated 1RM over time
export const GET = withAuth(async (req, user) => {
  const exerciseId = readExerciseId(req);
  if (exerciseId instanceof Response) return exerciseId;

  try {
    const sessions = await (await getDb())
      .collection("workoutSessions")
      .aggregate([
        { $match: { userId: user.sub, status: "Completed", "exercises.id": exerciseId } },
        { $unwind: "$exercises" },
        { $match: { "exercises.id": exerciseId } },
        { $project: { date: 1, time: 1, sets: "$exercises.sets" } },
        { $sort: { date: 1, time: 1 } },
      ])
      .toArray();

    if (sessions.length === 0) return Response.json([]);

    const setsOf = (session: { sets?: unknown }): StoredSet[] =>
      Array.isArray(session.sets) ? session.sets : [];
    const maxSetsCount = sessions.reduce((max, s) => Math.max(max, setsOf(s).length), 0);

    const data = Array.from({ length: maxSetsCount }, (_, setIndex) =>
      sessions.map((session) => {
        const set = setsOf(session)[setIndex];
        const hasData =
          set !== undefined &&
          typeof set.weight === "number" &&
          Number.isFinite(set.weight) &&
          typeof set.reps === "number" &&
          Number.isFinite(set.reps);
        return {
          label: formatDate(session.date),
          value: hasData ? estimateOneRepMax(set.weight as number, set.reps as number) : 0,
        };
      }),
    );

    return Response.json(data);
  } catch (error) {
    console.error("Error fetching reps-weight statistics:", error);
    return Response.json({ error: "Cannot fetch reps-weight statistics" }, { status: 500 });
  }
});
