"use client";

import React from "react";
import { useAuth } from "@/context/auth";
import { BASE_URL } from "@/lib/constants";
import showToast from "@/lib/toast";
import type { Measurement } from "@/lib/types";

export const MEASUREMENTS_API = `${BASE_URL}/api/database/measurements`;

/** All of the user's measurements (oldest first) plus add/delete helpers. */
export function useMeasurements() {
  const { user, fetchWithAuth } = useAuth();
  const [items, setItems] = React.useState<Measurement[] | null>(null);

  React.useEffect(() => {
    if (!user) return;
    fetchWithAuth(MEASUREMENTS_API, { method: "GET" })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        setItems(await r.json());
      })
      .catch(() => {
        setItems([]);
        showToast("errorToast", "Cannot load measurements. Check your internet connection.");
      });
  }, [user, fetchWithAuth]);

  const byType = React.useMemo(() => {
    const map = new Map<string, Measurement[]>();
    for (const m of items ?? []) map.set(m.type, [...(map.get(m.type) ?? []), m]);
    for (const list of map.values()) list.sort((a, b) => +new Date(a.date) - +new Date(b.date) || +new Date(a.createdAt) - +new Date(b.createdAt));
    return map;
  }, [items]);

  const add = React.useCallback(
    async (date: string, entries: { type: string; value: number }[]) => {
      const r = await fetchWithAuth(MEASUREMENTS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, entries }),
      });
      const body = await r.json().catch(() => null);
      if (!r.ok) throw new Error(body?.error || "Cannot save measurements");
      setItems((cur) => [...(cur ?? []), ...(body as Measurement[])]);
    },
    [fetchWithAuth],
  );

  const remove = React.useCallback(
    async (id: string) => {
      const r = await fetchWithAuth(MEASUREMENTS_API, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: id }),
      });
      if (!r.ok) throw new Error();
      setItems((cur) => (cur ?? []).filter((m) => m._id !== id));
    },
    [fetchWithAuth],
  );

  return { items, byType, add, remove };
}

export const latestOf = (list?: Measurement[]) => (list?.length ? list[list.length - 1] : undefined);

export const fmt = (v: number, step = 0.1) =>
  step >= 1 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toString();
