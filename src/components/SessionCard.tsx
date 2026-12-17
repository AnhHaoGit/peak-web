"use client";

import Link from "next/link";
import type { WorkoutSession } from "@/lib/types";
import { SymbolView } from "./SymbolView";

export const statusTextClass = (status?: string) =>
  status === "Not started yet"
    ? "text-accent-1"
    : status === "In progress"
      ? "text-accent-2"
      : status === "Completed"
        ? "text-accent-3"
        : "";

/** The session row used on Home and Calendar (list view). */
export function SessionCard({
  session,
  extra,
  onDelete,
}: {
  session: WorkoutSession;
  extra?: string | null;
  onDelete: (_id: string) => void;
}) {
  return (
    <Link
      href={`/${session._id}`}
      className="mb-3 flex flex-row items-center justify-between rounded-3xl border-2 border-primary bg-background/80 p-4 transition-transform duration-200 ease-ios active:scale-[0.98] active:opacity-80"
    >
      <div>
        <p className="font-sans-bold text-xl text-text-primary">{session.name}</p>
        <p className="mt-1 font-sans-regular text-sm text-text-secondary">
          {new Date(session.date).toLocaleDateString()} • {new Date(session.time).toLocaleTimeString()}
        </p>
        <div className="mt-2 flex flex-row items-center justify-between gap-3">
          <span className="font-sans-medium text-sm text-text-secondary">
            {session.exercises.length} exercise{session.exercises.length === 1 ? "" : "s"}
            {extra ? `  •  ${extra}` : ""}
          </span>
          <span className="flex items-center justify-center rounded-full border border-primary bg-primary/10 px-3 py-1">
            <span className={`font-sans-medium text-xs ${statusTextClass(session.status)}`}>
              {session.status ?? "Not started yet"}
            </span>
          </span>
        </div>
      </div>
      <button
        type="button"
        aria-label="Delete workout session"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDelete(session._id);
        }}
        className="relative mr-2 flex items-center justify-center rounded-full border border-white p-1 transition-transform duration-200 after:absolute after:-inset-3 active:scale-75"
      >
        <SymbolView name="multiply" size={10} />
      </button>
    </Link>
  );
}
