"use client";

import { useAuth } from "@/context/auth";
import GoogleIcon from "@/components/GoogleIcon";

export default function SignIn() {
  const { signIn } = useAuth();
  return (
    <main className="pt-safe mx-auto flex min-h-dvh w-full max-w-md flex-col items-center bg-background px-4">
      <div className="mt-30 flex flex-col items-center gap-2">
        <h1 className="font-sans-bold text-3xl text-text-primary">Welcome Back!</h1>
        <p className="text-text-primary">Your next session is one sign-in away.</p>
      </div>
      <button
        type="button"
        onClick={signIn}
        className="mt-15 flex flex-row items-center justify-center gap-4 rounded-2xl bg-white px-8 py-4 active:opacity-80 transition-transform duration-200 ease-ios active:scale-95"
      >
        <GoogleIcon />
        <span className="font-sans-semibold text-xl text-black">Sign in with Google</span>
      </button>
    </main>
  );
}
