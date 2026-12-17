import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { MEASUREMENT_TYPES } from "@/lib/measurement-types";
import { readJson, withAuth } from "@/lib/with-auth";

export const GET = withAuth(async (_req, user) => {
  try {
    const db = await getDb();
    const items = await db.collection("measurements").find({ userId: user.sub }).sort({ date: 1, createdAt: 1 }).toArray();
    return Response.json(items);
  } catch (error) {
    console.error("Error fetching measurements:", error);
    return Response.json({ error: "Cannot fetch measurements" }, { status: 500 });
  }
});

/** Body: { date, entries: [{ type, value }] } — several measurements logged at once. */
export const POST = withAuth(async (req, user) => {
  const body = await readJson(req);
  const date = new Date(String(body.date ?? ""));
  const entries = Array.isArray(body.entries) ? body.entries : [];
  if (Number.isNaN(date.getTime()) || entries.length === 0 || entries.length > 40) {
    return Response.json({ error: "Invalid measurements" }, { status: 400 });
  }
  const docs = [];
  for (const e of entries as { type?: unknown; value?: unknown }[]) {
    const type = MEASUREMENT_TYPES.find((t) => t.key === e?.type);
    const value = Number(e?.value);
    if (!type || !Number.isFinite(value) || value < type.min || value > type.max) {
      return Response.json({ error: `Invalid value for ${String(e?.type)}` }, { status: 400 });
    }
    docs.push({ userId: user.sub, type: type.key, value, date: date.toISOString(), createdAt: new Date() });
  }
  try {
    const db = await getDb();
    const result = await db.collection("measurements").insertMany(docs);
    return Response.json(docs.map((d, i) => ({ ...d, _id: result.insertedIds[i] })), { status: 201 });
  } catch (error) {
    console.error("Error saving measurements:", error);
    return Response.json({ error: "Cannot save measurements" }, { status: 500 });
  }
});

export const DELETE = withAuth(async (req, user) => {
  const { _id } = await readJson(req);
  if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
    return Response.json({ error: "Invalid measurement id" }, { status: 400 });
  }
  try {
    const db = await getDb();
    const result = await db.collection("measurements").deleteOne({ _id: new ObjectId(_id), userId: user.sub });
    if (result.deletedCount === 0) return Response.json({ error: "Measurement not found" }, { status: 404 });
    return Response.json({ message: "Measurement deleted" });
  } catch (error) {
    console.error("Error deleting measurement:", error);
    return Response.json({ error: "Cannot delete measurement" }, { status: 500 });
  }
});
