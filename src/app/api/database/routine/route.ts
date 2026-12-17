import { getDb } from "@/lib/db";
import { readJson, withAuth } from "@/lib/with-auth";

export const POST = withAuth(async (req, user) => {
  const { routine } = await readJson(req);
  if (!routine) {
    return Response.json({ error: "Missing routine payload" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const result = await db
      .collection("users")
      .updateOne({ sub: user.sub }, { $set: { routine } });

    if (result.matchedCount === 0) {
      return Response.json({ error: "Cannot find user's data" }, { status: 404 });
    }
    return Response.json({ message: "Update workout routine successfully!" });
  } catch (error) {
    console.error("Error updating user routine:", error);
    return Response.json({ error: "Cannot save user's data" }, { status: 500 });
  }
});
