"use client";

import { useRouter } from "next/navigation";
import { SymbolView } from "./SymbolView";

/** Equivalent of the iOS Stack header: black, no title, minimal back button. */
export function StackHeader({ fallback = "/" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <header className="pt-safe sticky top-0 z-40 bg-background px-2 pb-2">
      <button
        type="button"
        aria-label="Back"
        onClick={() => (window.history.length > 1 ? router.back() : router.replace(fallback))}
        className="flex size-11 items-center justify-center rounded-full active:opacity-60"
      >
        <SymbolView name="chevron.left" size={26} weight="bold" />
      </button>
    </header>
  );
}
