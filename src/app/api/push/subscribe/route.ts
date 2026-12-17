import { getDb } from "@/lib/db";
import { readJson, withAuth } from "@/lib/with-auth";

/** Saves this device's Web Push subscription. Body: { subscription: PushSubscriptionJSON } */
export const POST = withAuth(async (req, user) => {
  const body = await readJson(req);
  const sub = body.subscription as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | undefined;
  if (
    !sub ||
    typeof sub.endpoint !== "string" ||
    !sub.endpoint.startsWith("https://") ||
    typeof sub.keys?.p256dh !== "string" ||
    typeof sub.keys?.auth !== "string"
  ) {
    return Response.json({ error: "Invalid subscription" }, { status: 400 });
  }
  try {
    const db = await getDb();
    await db.collection("pushSubscriptions").updateOne(
      { endpoint: sub.endpoint },
      {
        $set: {
          userId: user.sub,
          endpoint: sub.endpoint,
          keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
          userAgent: req.headers.get("user-agent")?.slice(0, 200) ?? "",
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true },
    );
    return Response.json({ message: "Subscribed" }, { status: 201 });
  } catch (error) {
    console.error("Error saving push subscription:", error);
    return Response.json({ error: "Cannot save subscription" }, { status: 500 });
  }
});

/** Body: { endpoint } */
export const DELETE = withAuth(async (req, user) => {
  const { endpoint } = await readJson(req);
  if (typeof endpoint !== "string") return Response.json({ error: "Invalid endpoint" }, { status: 400 });
  try {
    const db = await getDb();
    await db.collection("pushSubscriptions").deleteOne({ endpoint, userId: user.sub });
    return Response.json({ message: "Unsubscribed" });
  } catch (error) {
    console.error("Error removing push subscription:", error);
    return Response.json({ error: "Cannot remove subscription" }, { status: 500 });
  }
});
