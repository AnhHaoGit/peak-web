"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { SymbolView } from "./SymbolView";

const tabs = [
  { href: "/", title: "Home", symbol: "house.fill", match: (p: string) => p === "/" || p.startsWith("/add-workout-session") },
  { href: "/calendar", title: "Calendar", symbol: "calendar", match: (p: string) => p.startsWith("/calendar") },
  { href: "/exercises", title: "Exercises", symbol: "figure.strengthtraining.traditional", match: (p: string) => p.startsWith("/exercises") },
  { href: "/statistics", title: "Statistics", symbol: "chart.line.uptrend.xyaxis", match: (p: string) => p.startsWith("/statistics") },
  { href: "/profile", title: "Profile", symbol: "person.crop.circle", match: (p: string) => p.startsWith("/profile") },
];

/** Floating pill tab bar, same metrics as the iOS app (constants/theme.ts tabBar). */
export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 z-50 mx-auto max-w-md px-5"
      style={{ bottom: "max(env(safe-area-inset-bottom), 20px)" }}
    >
      <div className="flex h-16 items-center justify-around rounded-[40px] border border-accent-2 bg-primary">
        {tabs.map((tab) => {
          const focused = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-label={tab.title}
              aria-current={focused ? "page" : undefined}
              className="flex size-12 items-center justify-center"
            >
              <span className={clsx("flex size-12 items-center justify-center rounded-full", focused && "bg-text-primary")}>
                <SymbolView name={tab.symbol} tintColor={focused ? "#000000" : "#FFFFFF"} weight="bold" />
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
