import "server-only";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export type AuthUser = { sub: string; email?: string; name?: string };

/**
 * Wraps a Route Handler so it only runs for a signed-in user.
 * The NextAuth session cookie replaces the iOS app's Bearer access token;
 * `user.sub` is the Google subject id used as `userId` in MongoDB.
 */
export function withAuth(
  handler: (req: NextRequest, user: AuthUser) => Promise<Response>,
) {
  return async (req: NextRequest): Promise<Response> => {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
      return Response.json({ error: "Authentication required" }, { status: 401 });
    }
    return handler(req, {
      sub: token.sub,
      email: token.email ?? undefined,
      name: token.name ?? undefined,
    });
  };
}

/** Reads a JSON body, or {} when it is missing or invalid. */
export async function readJson(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}
