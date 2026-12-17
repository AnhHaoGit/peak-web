"use client";

import React from "react";
import { useAuth } from "@/context/auth";
import { useUser } from "@/context/user";
import { useWorkoutSessions } from "@/context/workout-sessions";
import { BASE_URL } from "@/lib/constants";
import showToast from "@/lib/toast";

const THRESHOLD = 72; // px of (resisted) pull needed to refresh
const HOLD = 56; // where the content rests while refreshing
const MAX = 140;
const MIN_SPIN_MS = 600; // keep the spinner long enough to read as a refresh

/** iOS-like rubber band: moves 1:1 at first, then gets heavier. */
const resist = (d: number) => MAX * (1 - Math.exp(-d / (MAX * 1.6)));

/**
 * Touch pull-to-refresh that reloads user data + sessions, like the iOS
 * RefreshControl. Runs on native (non-passive) listeners and writes the
 * transform straight to the DOM, so dragging never waits on a React render.
 */
const PullToRefreshComponent = ({ children }: { children: React.ReactNode }) => {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const indicatorRef = React.useRef<HTMLDivElement>(null);
  const spinnerRef = React.useRef<SVGSVGElement>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const refreshingRef = React.useRef(false);

  const { user, fetchWithAuth } = useAuth();
  const { updateUserData } = useUser();
  const { saveWorkoutSessions } = useWorkoutSessions();

  const refreshData = React.useCallback(async () => {
    if (!user) return;
    try {
      const [userResponse, sessionsResponse] = await Promise.all([
        fetchWithAuth(`${BASE_URL}/api/database/user`, { method: "GET" }),
        fetchWithAuth(`${BASE_URL}/api/database/workout-sessions`, { method: "GET" }),
      ]);
      if (userResponse.ok) updateUserData(await userResponse.json());
      if (sessionsResponse.ok) saveWorkoutSessions(await sessionsResponse.json());
      if (!userResponse.ok || !sessionsResponse.ok) throw new Error("Failed to refresh data");
    } catch (error) {
      console.error("Failed to refresh data", error);
      showToast("errorToast", "Failed to refresh data. Check your internet connection.");
    }
  }, [fetchWithAuth, saveWorkoutSessions, updateUserData, user]);

  const refreshRef = React.useRef(refreshData);
  React.useEffect(() => {
    refreshRef.current = refreshData;
  }, [refreshData]);

  React.useEffect(() => {
    const root = rootRef.current;
    const content = contentRef.current;
    const indicator = indicatorRef.current;
    const spinner = spinnerRef.current;
    if (!root || !content || !indicator || !spinner) return;

    let startY: number | null = null;
    let startX = 0;
    let pulling = false;
    let offset = 0;
    let armed = false;

    const paint = (y: number, animate: boolean) => {
      offset = y;
      const t = animate ? "transform .45s var(--ease-ios), opacity .3s" : "none";
      content.style.transition = t;
      indicator.style.transition = t;
      content.style.transform = y ? `translate3d(0, ${y}px, 0)` : "";
      const p = Math.min(y / THRESHOLD, 1);
      indicator.style.opacity = String(refreshingRef.current ? 1 : p);
      indicator.style.transform = `translate3d(0, ${y / 2 - 20}px, 0) scale(${0.6 + 0.4 * p})`;
      if (!refreshingRef.current) spinner.style.transform = `rotate(${y * 3}deg)`;
    };

    const onStart = (e: TouchEvent) => {
      if (
        refreshingRef.current ||
        e.touches.length > 1 ||
        window.scrollY > 0 ||
        (e.target as Element).closest?.("[data-ptr-ignore]") // sheets/modals own their gestures
      )
        return (startY = null);
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      pulling = false;
      armed = false;
    };

    const onMove = (e: TouchEvent) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      const dx = e.touches[0].clientX - startX;
      if (!pulling) {
        // Decide once: a downward, mostly-vertical drag at the top of the page.
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || window.scrollY > 0) return (startY = null);
        pulling = true;
      }
      e.preventDefault(); // we own this gesture: no page scroll / native bounce
      const y = resist(Math.max(dy, 0));
      paint(y, false);
      if (!armed && y >= THRESHOLD) {
        armed = true;
        navigator.vibrate?.(8);
      } else if (armed && y < THRESHOLD) armed = false;
    };

    const onEnd = () => {
      if (startY === null) return;
      startY = null;
      if (!pulling) return;
      pulling = false;
      if (offset >= THRESHOLD) {
        refreshingRef.current = true;
        setRefreshing(true);
        paint(HOLD, true);
        const started = Date.now();
        refreshRef.current().finally(() => {
          const wait = Math.max(0, MIN_SPIN_MS - (Date.now() - started));
          setTimeout(() => {
            refreshingRef.current = false;
            setRefreshing(false);
            paint(0, true);
          }, wait);
        });
      } else {
        paint(0, true);
      }
    };

    root.addEventListener("touchstart", onStart, { passive: true });
    root.addEventListener("touchmove", onMove, { passive: false });
    root.addEventListener("touchend", onEnd);
    root.addEventListener("touchcancel", onEnd);
    return () => {
      root.removeEventListener("touchstart", onStart);
      root.removeEventListener("touchmove", onMove);
      root.removeEventListener("touchend", onEnd);
      root.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  return (
    <div ref={rootRef} className="pt-safe pb-tabbar relative min-h-dvh overflow-x-clip bg-background px-4">
      <div
        ref={indicatorRef}
        aria-hidden={!refreshing}
        role={refreshing ? "status" : undefined}
        className="pointer-events-none absolute inset-x-0 z-10 flex justify-center opacity-0"
        style={{ top: "max(env(safe-area-inset-top), 16px)" }}
      >
        <svg
          ref={spinnerRef}
          viewBox="0 0 24 24"
          width="26"
          height="26"
          className={refreshing ? "animate-spin" : undefined}
        >
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x="11"
              y="2"
              width="2.2"
              height="6"
              rx="1.1"
              fill="#fff"
              opacity={0.25 + (i / 8) * 0.75}
              transform={`rotate(${i * 45} 12 12)`}
            />
          ))}
        </svg>
      </div>
      <div ref={contentRef}>
        {children}
      </div>
    </div>
  );
};

export default PullToRefreshComponent;
