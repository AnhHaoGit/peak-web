import { getDb } from "@/lib/db";
import formatDate from "@/lib/format-date";
import { readName } from "@/lib/statistics";
import { withAuth } from "@/lib/with-auth";

// GET ?name= — total weight × reps per completed session with that name
export const GET = withAuth(async (req, user) => {
  const name = readName(req);
  if (name instanceof Response) return name;

  try {
    const result = await (await getDb())
      .collection("workoutSessions")
      .aggregate([
        { $match: { userId: user.sub, status: "Completed", name } },
        { $unwind: "$exercises" },
        { $unwind: "$exercises.sets" },
        {
          $group: {
            _id: "$_id",
            date: { $first: "$date" },
            time: { $first: "$time" },
            volume: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ["$exercises.sets.weight", null] },
                      { $ne: ["$exercises.sets.reps", null] },
                    ],
                  },
                  { $multiply: ["$exercises.sets.weight", "$exercises.sets.reps"] },
                  0,
                ],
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
        value: Math.round(session.volume * 100) / 100,
      })),
    );
  } catch (error) {
    console.error("Error fetching volume statistics:", error);
    return Response.json({ error: "Cannot fetch volume statistics" }, { status: 500 });
  }
});
