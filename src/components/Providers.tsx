"use client";

import { SessionProvider } from "next-auth/react";
import { AuthProvider } from "@/context/auth";
import { UserProvider } from "@/context/user";
import { WorkoutSessionsProvider } from "@/context/workout-sessions";
import { NetworkProvider } from "@/context/network";
import { Toaster } from "./Toaster";
import { ServiceWorkerRegister } from "./ServiceWorkerRegister";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthProvider>
        <UserProvider>
          <WorkoutSessionsProvider>
            <NetworkProvider>{children}</NetworkProvider>
          </WorkoutSessionsProvider>
        </UserProvider>
      </AuthProvider>
      <Toaster />
      <ServiceWorkerRegister />
    </SessionProvider>
  );
}
