import { getDb } from "@/lib/db";
import { withAuth } from "@/lib/with-auth";

export const GET = withAuth(async (_req, user) => {
  try {
    const db = await getDb();
    const userData = await db.collection("users").findOne({ sub: user.sub });
    if (!userData) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
    return Response.json(userData);
  } catch (error) {
    console.error("Error fetching user data:", error);
    return Response.json({ error: "Cannot fetch user's data" }, { status: 500 });
  }
});

/** Deletes the account and everything stored for it (web and iOS share this data). */
export const DELETE = withAuth(async (_req, user) => {
  try {
    const db = await getDb();
    await Promise.all([
      db.collection("workoutSessions").deleteMany({ userId: user.sub }),
      db.collection("achievements").deleteMany({ userId: user.sub }),
      db.collection("measurements").deleteMany({ userId: user.sub }),
      db.collection("pushSubscriptions").deleteMany({ userId: user.sub }),
    ]);
    await db.collection("users").deleteOne({ sub: user.sub });
    return Response.json({ message: "Account deleted" });
  } catch (error) {
    console.error("Error deleting account:", error);
    return Response.json({ error: "Cannot delete account" }, { status: 500 });
  }
});
