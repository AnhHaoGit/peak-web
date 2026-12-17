import "server-only";
import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { getDb } from "./db";

type GoogleProfile = {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
};

/**
 * Same "users" document the iOS app creates on sign-in, keyed by Google's
 * `sub`, so the web and iOS apps share one account and one set of sessions.
 */
async function upsertUser(profile: GoogleProfile) {
  const users = (await getDb()).collection("users");
  const now = Math.floor(Date.now() / 1000);
  await users.updateOne(
    { sub: profile.sub },
    {
      $setOnInsert: {
        sub: profile.sub,
        email: profile.email,
        name: profile.name,
        picture: profile.picture,
        given_name: profile.given_name,
        family_name: profile.family_name,
      },
      $set: { iat: now, exp: now + SESSION_MAX_AGE },
    },
    { upsert: true },
  );
}

const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days, like the iOS app's token

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      authorization: { params: { prompt: "select_account" } },
    }),
  ],
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google" || !profile) return false;
      try {
        await upsertUser(profile as GoogleProfile);
        return true;
      } catch (error) {
        console.error("Error creating user:", error);
        return false;
      }
    },
    async jwt({ token, profile }) {
      if (profile) {
        const p = profile as GoogleProfile;
        // Google's subject id is the userId used in every collection.
        token.sub = p.sub;
        token.name = p.name;
        token.picture = p.picture;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = {
        ...session.user,
        sub: token.sub as string,
        name: token.name,
        image: token.picture,
      };
      return session;
    },
  },
};
