"use client";

import React from "react";
import { useAuth } from "@/context/auth";
import { useUser } from "@/context/user";
import { BASE_URL } from "@/lib/constants";

/** User document from MongoDB; fetched once if a screen is opened directly. */
export function useUserData() {
  const { user, fetchWithAuth } = useAuth();
  const { userData, updateUserData } = useUser();

  React.useEffect(() => {
    if (!user || userData) return;
    fetchWithAuth(`${BASE_URL}/api/database/user`, { method: "GET" })
      .then(async (r) => {
        if (r.ok) updateUserData(await r.json());
      })
      .catch(() => {});
  }, [user, userData, fetchWithAuth, updateUserData]);

  return { userData, updateUserData };
}

/** Name and picture to show: the user's edits win over the Google account. */
export function useDisplayProfile() {
  const { user } = useAuth();
  const { userData } = useUser();
  return {
    name: userData?.name || user?.name || "",
    picture: userData?.customPicture || userData?.picture || user?.picture || "",
  };
}

/** PATCH /api/database/profile and mirror the change locally. */
export function useUpdateProfile() {
  const { fetchWithAuth } = useAuth();
  const { updateUserData } = useUser();
  return React.useCallback(
    async (patch: Record<string, unknown>) => {
      const res = await fetchWithAuth(`${BASE_URL}/api/database/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Update failed");
      updateUserData(body);
      return body;
    },
    [fetchWithAuth, updateUserData],
  );
}
