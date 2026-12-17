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
