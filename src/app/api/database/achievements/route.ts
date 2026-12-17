import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { readJson, withAuth } from "@/lib/with-auth";

const KINDS = ["weight", "reps", "hold", "time", "distance", "custom"] as const;

export const GET = withAuth(async (_req, user) => {
  try {
    const db = await getDb();
    const items = await db.collection("achievements").find({ userId: user.sub }).sort({ date: -1, createdAt: -1 }).toArray();
    return Response.json(items);
  } catch (error) {
    console.error("Error fetching achievements:", error);
    return Response.json({ error: "Cannot fetch achievements" }, { status: 500 });
  }
});

export const POST = withAuth(async (req, user) => {
  const body = await readJson(req);
  const kind = KINDS.find((k) => k === body.kind);
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 80) : "";
  const value = Number(body.value);
  const date = new Date(String(body.date ?? ""));
  if (!kind || !title || !Number.isFinite(value) || value <= 0 || value > 1e6 || Number.isNaN(date.getTime())) {
    return Response.json({ error: "Invalid achievement" }, { status: 400 });
  }
  const reps = body.reps == null || body.reps === "" ? null : Number(body.reps);
  if (reps !== null && (!Number.isInteger(reps) || reps < 1 || reps > 1000)) {
    return Response.json({ error: "Invalid reps" }, { status: 400 });
  }
  const exerciseId = Number.isInteger(body.exerciseId) ? (body.exerciseId as number) : null;

  const doc = {
    userId: user.sub,
    kind,
    title,
    exerciseId,
    value,
    reps: kind === "weight" ? reps : null,
    unit: kind === "custom" && typeof body.unit === "string" ? body.unit.trim().slice(0, 16) : undefined,
    date: date.toISOString(),
    note: typeof body.note === "string" ? body.note.trim().slice(0, 280) : "",
    createdAt: new Date(),
  };
  try {
    const db = await getDb();
    const result = await db.collection("achievements").insertOne(doc);
    return Response.json({ ...doc, _id: result.insertedId }, { status: 201 });
  } catch (error) {
    console.error("Error creating achievement:", error);
    return Response.json({ error: "Cannot create achievement" }, { status: 500 });
  }
});

export const DELETE = withAuth(async (req, user) => {
  const { _id } = await readJson(req);
  if (typeof _id !== "string" || !ObjectId.isValid(_id)) {
    return Response.json({ error: "Invalid achievement id" }, { status: 400 });
  }
  try {
    const db = await getDb();
    const result = await db.collection("achievements").deleteOne({ _id: new ObjectId(_id), userId: user.sub });
    if (result.deletedCount === 0) return Response.json({ error: "Achievement not found" }, { status: 404 });
    return Response.json({ message: "Achievement deleted" });
  } catch (error) {
    console.error("Error deleting achievement:", error);
    return Response.json({ error: "Cannot delete achievement" }, { status: 500 });
  }
});
