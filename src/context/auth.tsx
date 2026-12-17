"use client";

import * as React from "react";
import { signIn as nextAuthSignIn, signOut as nextAuthSignOut, useSession } from "next-auth/react";
import showToast from "@/lib/toast";

export type AuthUser = { sub: string; name: string; email?: string; picture?: string };

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: () => void;
  signOut: () => void;
  fetchWithAuth: (url: string, options: RequestInit) => Promise<Response>;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

/** Same API as the iOS app's context/auth.tsx, backed by NextAuth. */
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const { data: session, status } = useSession();
  const sessionUser = session?.user;

  const user = React.useMemo<AuthUser | null>(
    () =>
      sessionUser
        ? {
            sub: sessionUser.sub,
            name: sessionUser.name ?? "",
            email: sessionUser.email ?? undefined,
            picture: sessionUser.image ?? undefined,
          }
        : null,
    [sessionUser],
  );

  const signIn = React.useCallback(() => {
    nextAuthSignIn("google", { callbackUrl: "/" }).catch(() =>
      showToast("errorToast", "Cannot sign you in. Try again later."),
    );
  }, []);

  const signOut = React.useCallback(() => {
    nextAuthSignOut({ callbackUrl: "/login" });
  }, []);

  // Same signature as the iOS app. The NextAuth session cookie authenticates
  // same-origin /api requests, so no Authorization header is needed.
  const fetchWithAuth = React.useCallback(
    async (url: string, options: RequestInit) => {
      const response = await fetch(url, { ...options, credentials: "same-origin" });
      if (response.status === 401) {
        showToast("errorToast", "Your session has expired. Please sign in.");
        nextAuthSignOut({ callbackUrl: "/login" });
      }
      return response;
    },
    [],
  );

  const value = React.useMemo(
    () => ({ user, isLoading: status === "loading", signIn, signOut, fetchWithAuth }),
    [user, status, signIn, signOut, fetchWithAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
