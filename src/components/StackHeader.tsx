"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { SymbolView } from "./SymbolView";
import { markBackNavigation } from "./RouteTransition";

const EDGE = 28; // px from the left edge where the back swipe can start

/**
 * Equivalent of the iOS Stack header: black, no title, minimal back button.
 * Also adds the iOS "swipe from the left edge to go back" gesture, except in
 * iOS Safari's browser UI, which already has its own.
 */
export function StackHeader({ fallback = "/" }: { fallback?: string }) {
  const router = useRouter();
  const headerRef = React.useRef<HTMLElement>(null);

  const goBack = React.useCallback(() => {
    markBackNavigation();
    if (window.history.length > 1) router.back();
    else router.replace(fallback);
  }, [router, fallback]);

  const goBackRef = React.useRef(goBack);
  React.useEffect(() => {
    goBackRef.current = goBack;
  }, [goBack]);

  React.useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const iOS = /iP(hone|ad|od)/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    if (iOS && !standalone) return;

    const page = headerRef.current?.closest<HTMLElement>("[data-route]");
    if (!page) return;

    let start: { x: number; y: number; t: number } | null = null;
    let tracking = false;
    let dx = 0;

    const set = (x: number, animate: boolean) => {
      page.style.transition = animate ? "transform .35s var(--ease-ios), box-shadow .35s" : "none";
      page.style.transform = x ? `translate3d(${x}px,0,0)` : "";
      page.style.boxShadow = x ? "-12px 0 30px rgba(0,0,0,.6)" : "";
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      start = e.touches.length === 1 && t.clientX <= EDGE ? { x: t.clientX, y: t.clientY, t: e.timeStamp } : null;
      tracking = false;
      dx = 0;
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const t = e.touches[0];
      const mx = t.clientX - start.x;
      const my = t.clientY - start.y;
      if (!tracking) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        if (mx <= 0 || Math.abs(my) > Math.abs(mx)) return void (start = null);
        tracking = true;
      }
      e.preventDefault();
      dx = Math.max(0, mx);
      set(dx, false);
    };
    const onEnd = (e: TouchEvent) => {
      if (!start || !tracking) return void (start = null);
      const velocity = dx / Math.max(1, e.timeStamp - start.t);
      start = null;
      const width = page.offsetWidth;
      if (dx > width * 0.35 || (dx > 60 && velocity > 0.6)) {
        set(width, true);
        setTimeout(() => goBackRef.current(), 220);
      } else {
        set(0, true);
      }
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  return (
    <header ref={headerRef} className="pt-safe sticky top-0 z-40 bg-background px-2 pb-2">
      <button
        type="button"
        aria-label="Back"
        onClick={goBack}
        className="flex size-11 items-center justify-center rounded-full transition-transform duration-200 active:scale-90 active:opacity-60"
      >
        <SymbolView name="chevron.left" size={26} weight="bold" />
      </button>
    </header>
  );
}
