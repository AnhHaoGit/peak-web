import "server-only";
import type { Db } from "mongodb";
import * as webpush from "web-push";

export type PushPayload = {
  title: string;
  body: string;
  /** page to open when the notification is tapped */
  url?: string;
  /** notifications with the same tag replace each other */
  tag?: string;
};

let configured: boolean | null = null;

/** Web Push needs VAPID keys (see README). Returns false while they are unset. */
export function pushConfigured() {
  if (configured !== null) return configured;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";
  if (!publicKey || !privateKey) return (configured = false);
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return (configured = true);
}

/** Sends to every device the user turned notifications on for; drops dead ones. */
export async function sendPushToUser(db: Db, userId: string, payload: PushPayload) {
  if (!pushConfigured()) return { sent: 0, failed: 0 };
  const subs = await db.collection("pushSubscriptions").find({ userId }).toArray();
  let sent = 0;
  let failed = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          JSON.stringify(payload),
          { TTL: 60 * 60, urgency: "high" },
        );
        sent++;
      } catch (error) {
        failed++;
        const status = (error as { statusCode?: number }).statusCode;
        // 404/410: the browser dropped this subscription
        if (status === 404 || status === 410) {
          await db.collection("pushSubscriptions").deleteOne({ _id: sub._id });
        } else {
          console.error("Push failed:", status, (error as Error).message);
        }
      }
    }),
  );
  return { sent, failed };
}
