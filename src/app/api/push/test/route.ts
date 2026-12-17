import { getDb } from "@/lib/db";
import { pushConfigured, sendPushToUser } from "@/lib/push";
import { withAuth } from "@/lib/with-auth";

export const POST = withAuth(async (_req, user) => {
  if (!pushConfigured()) {
    return Response.json({ error: "Push notifications are not configured on the server" }, { status: 503 });
  }
  try {
    const db = await getDb();
    const result = await sendPushToUser(db, user.sub, {
      title: "Peak",
      body: "Notifications are working. Time to hit a new peak!",
      url: "/",
      tag: "test",
    });
    if (result.sent === 0) return Response.json({ error: "No device is subscribed" }, { status: 404 });
    return Response.json(result);
  } catch (error) {
    console.error("Error sending test push:", error);
    return Response.json({ error: "Cannot send notification" }, { status: 500 });
  }
});
