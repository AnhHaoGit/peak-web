"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { SymbolView } from "@/components/SymbolView";

export default function NoConnectionScreen() {
  const router = useRouter();
  const [isRetrying, setIsRetrying] = React.useState(false);

  const handleRetry = () => {
    setIsRetrying(true);
    setTimeout(() => {
      if (navigator.onLine) router.back();
      setIsRetrying(false);
    }, 400);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center bg-background px-6">
      <div className="relative mb-8 flex items-center justify-center">
        <span className="absolute size-[88px] animate-[pulse-ring_1.4s_ease-out_infinite] rounded-full border-2 border-accent-1" />
        <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-accent-1 bg-accent-1/10">
          <SymbolView name="wifi.slash" tintColor="#ff5050" size={32} weight="bold" />
        </span>
      </div>

      <h1 className="text-center font-sans-bold text-2xl text-text-primary">No connection</h1>
      <p className="mt-2 max-w-xs text-center font-sans-regular text-base text-text-secondary">
        Your workout data is safe. Reconnect to Wi-Fi or mobile data to keep going.
      </p>

      <button
        type="button"
        onClick={handleRetry}
        disabled={isRetrying}
        className="mt-8 rounded-full bg-white px-6 py-3 active:opacity-70 transition-transform duration-200 ease-ios active:scale-95"
      >
        <span className="font-sans-semibold text-base text-black">{isRetrying ? "Checking..." : "Try again"}</span>
      </button>

      <div className="mt-6 flex flex-row items-center gap-2 rounded-full border-2 border-primary px-4 py-2">
        <span className="h-2 w-2 rounded-full bg-accent-1" />
        <span className="font-sans-medium text-xs text-text-secondary">Reconnecting automatically when a signal is found</span>
      </div>
      <style>{`@keyframes pulse-ring{from{transform:scale(1);opacity:.35}to{transform:scale(1.8);opacity:0}}`}</style>
    </main>
  );
}
