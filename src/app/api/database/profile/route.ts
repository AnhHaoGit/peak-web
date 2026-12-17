import { getDb } from "@/lib/db";
import { readJson, withAuth } from "@/lib/with-auth";
import { isValidTimeZone } from "@/lib/zoned-time";
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from "@/lib/types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_PICTURE = 300_000; // chars of data URL (~220 KB image)

/**
 * Updates the editable parts of the profile. Only the fields sent are changed:
 * name, birthday, customPicture, timezone, notificationSettings.
 */
export const PATCH = withAuth(async (req, user) => {
  const body = await readJson(req);
  const $set: Record<string, unknown> = {};
  const $unset: Record<string, ""> = {};

  if ("name" in body) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 60) return Response.json({ error: "Name must be 1-60 characters" }, { status: 400 });
    $set.name = name;
  }
  if ("birthday" in body) {
    if (body.birthday === null || body.birthday === "") $unset.birthday = "";
    else if (typeof body.birthday === "string" && DATE_RE.test(body.birthday) && new Date(body.birthday) < new Date())
      $set.birthday = body.birthday;
    else return Response.json({ error: "Invalid birthday" }, { status: 400 });
  }
  if ("customPicture" in body) {
    if (body.customPicture === null) $unset.customPicture = "";
    else if (
      typeof body.customPicture === "string" &&
      /^data:image\/(jpeg|png|webp);base64,/.test(body.customPicture) &&
      body.customPicture.length <= MAX_PICTURE
    )
      $set.customPicture = body.customPicture;
    else return Response.json({ error: "Invalid picture" }, { status: 400 });
  }
  if ("timezone" in body) {
    if (!isValidTimeZone(body.timezone)) return Response.json({ error: "Invalid timezone" }, { status: 400 });
    $set.timezone = body.timezone;
  }
  if ("notificationSettings" in body) {
    const n = (body.notificationSettings ?? {}) as Partial<NotificationSettings>;
    const lead = Number(n.reminderLeadMinutes);
    const settings: NotificationSettings = {
      workoutReminders: typeof n.workoutReminders === "boolean" ? n.workoutReminders : DEFAULT_NOTIFICATION_SETTINGS.workoutReminders,
      reminderLeadMinutes: [0, 15, 30, 60, 120].includes(lead) ? lead : DEFAULT_NOTIFICATION_SETTINGS.reminderLeadMinutes,
      dailySummary: typeof n.dailySummary === "boolean" ? n.dailySummary : DEFAULT_NOTIFICATION_SETTINGS.dailySummary,
      dailySummaryTime:
        typeof n.dailySummaryTime === "string" && TIME_RE.test(n.dailySummaryTime)
          ? n.dailySummaryTime
          : DEFAULT_NOTIFICATION_SETTINGS.dailySummaryTime,
    };
    $set.notificationSettings = settings;
  }

  if (Object.keys($set).length === 0 && Object.keys($unset).length === 0) {
    return Response.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const update: Record<string, unknown> = {};
    if (Object.keys($set).length) update.$set = $set;
    if (Object.keys($unset).length) update.$unset = $unset;
    const result = await db.collection("users").updateOne({ sub: user.sub }, update);
    if (result.matchedCount === 0) return Response.json({ error: "User not found" }, { status: 404 });
    return Response.json({ ...$set, ...Object.fromEntries(Object.keys($unset).map((k) => [k, null])) });
  } catch (error) {
    console.error("Error updating profile:", error);
    return Response.json({ error: "Cannot update profile" }, { status: 500 });
  }
});
