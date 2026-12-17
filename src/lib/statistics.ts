import "server-only";
import type { NextRequest } from "next/server";

/** Reads ?exerciseId= as a number; returns a 400 Response when invalid. */
export function readExerciseId(req: NextRequest): number | Response {
  const param = req.nextUrl.searchParams.get("exerciseId");
  if (!param) {
    return Response.json(
      { error: "Missing required query param: exerciseId" },
      { status: 400 },
    );
  }
  const exerciseId = Number(param);
  if (Number.isNaN(exerciseId)) {
    return Response.json({ error: "exerciseId must be a number" }, { status: 400 });
  }
  return exerciseId;
}

/** Reads ?name= (workout session name); returns a 400 Response when missing. */
export function readName(req: NextRequest): string | Response {
  const name = req.nextUrl.searchParams.get("name");
  if (!name) {
    return Response.json({ error: "Missing required query param: name" }, { status: 400 });
  }
  return name;
}
