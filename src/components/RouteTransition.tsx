"use client";

import React from "react";
import { usePathname } from "next/navigation";

const TAB_ROOTS = new Set(["/", "/calendar", "/exercises", "/statistics", "/profile"]);

// Set when the next screen comes from going back (history pop / back button),
// so it fades in instead of sliding in from the right like a push.
let goingBack = false;
export const markBackNavigation = () => {
  goingBack = true;
};
if (typeof window !== "undefined") window.addEventListener("popstate", markBackNavigation);

/**
 * Remounts the screen on every route change and plays an entrance:
 * tab roots fade/rise in, pushed screens slide in from the right (iOS push),
 * screens reached by going back just fade in.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <Screen key={pathname} pathname={pathname}>
      {children}
    </Screen>
  );
}

function Screen({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  // Decided once, when this screen mounts.
  const [{ kind, back }] = React.useState(() => {
    const wasBack = goingBack;
    goingBack = false;
    return { back: wasBack, kind: wasBack || TAB_ROOTS.has(pathname) ? "animate-page-in" : "animate-push-in" };
  });
  // A new screen starts at the top; going back keeps the browser's restored position.
  React.useLayoutEffect(() => {
    if (!back) window.scrollTo(0, 0);
  }, [back]);
  return (
    <div data-route className={kind} style={{ animationFillMode: "backwards" }}>
      {children}
    </div>
  );
}
