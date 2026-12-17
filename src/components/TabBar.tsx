"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SymbolView } from "./SymbolView";

const tabs = [
  { href: "/", title: "Home", symbol: "house.fill", match: (p: string) => p === "/" || p.startsWith("/add-workout-session") },
  { href: "/calendar", title: "Calendar", symbol: "calendar", match: (p: string) => p.startsWith("/calendar") },
  { href: "/exercises", title: "Exercises", symbol: "figure.strengthtraining.traditional", match: (p: string) => p.startsWith("/exercises") },
  { href: "/statistics", title: "Statistics", symbol: "chart.line.uptrend.xyaxis", match: (p: string) => p.startsWith("/statistics") },
  { href: "/profile", title: "Profile", symbol: "person.crop.circle", match: (p: string) => p.startsWith("/profile") },
];

/**
 * Floating pill tab bar, same metrics as the iOS app (constants/theme.ts tabBar).
 * The white "selected" circle slides between tabs with a springy curve.
 */
export function TabBar() {
  const pathname = usePathname();
  const active = tabs.findIndex((t) => t.match(pathname));

  return (
    <nav
      className="fixed inset-x-0 z-50 mx-auto max-w-md animate-fade-up px-5"
      style={{ bottom: "max(env(safe-area-inset-bottom), 20px)" }}
    >
      <div className="relative grid h-16 grid-cols-5 items-center rounded-[40px] border border-accent-2 bg-primary/90 backdrop-blur-xl">
        {/* sliding indicator: one column wide, centered circle */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 flex w-1/5 items-center justify-center transition-[translate,opacity] duration-500 ease-spring"
          style={{ translate: `${Math.max(active, 0) * 100}% 0`, opacity: active < 0 ? 0 : 1 }}
        >
          <span className="size-12 rounded-full bg-text-primary" />
        </span>

        {tabs.map((tab, i) => {
          const focused = i === active;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-label={tab.title}
              aria-current={focused ? "page" : undefined}
              className="group relative flex h-full items-center justify-center"
            >
              <span className="flex size-12 items-center justify-center transition-transform duration-300 ease-spring group-active:scale-85">
                <SymbolView
                  name={tab.symbol}
                  tintColor={focused ? "#000000" : "#FFFFFF"}
                  weight="bold"
                  className="transition-colors delay-75 duration-300"
                />
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
