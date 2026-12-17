import { getDb } from "@/lib/db";
import formatDate from "@/lib/format-date";
import { readName } from "@/lib/statistics";
import { withAuth } from "@/lib/with-auth";

// GET ?name= — minutes from startedAt to finishedAt per completed session
export const GET = withAuth(async (req, user) => {
  const name = readName(req);
  if (name instanceof Response) return name;

  try {
    const result = await (await getDb())
      .collection("workoutSessions")
      .aggregate([
        {
          $match: {
            userId: user.sub,
            status: "Completed",
            name,
            startedAt: { $exists: true, $ne: null },
            finishedAt: { $exists: true, $ne: null },
          },
        },
        {
          $project: {
            date: 1,
            time: 1,
            durationMinutes: {
              $divide: [
                { $subtract: [{ $toDate: "$finishedAt" }, { $toDate: "$startedAt" }] },
                60000,
              ],
            },
          },
        },
        { $sort: { date: 1, time: 1 } },
      ])
      .toArray();

    return Response.json(
      result.map((session) => ({
        label: formatDate(session.date),
        value: Math.round(session.durationMinutes * 100) / 100,
      })),
    );
  } catch (error) {
    console.error("Error fetching duration statistics:", error);
    return Response.json({ error: "Cannot fetch duration statistics" }, { status: 500 });
  }
});
