"use client";

import React from "react";
import { registerServiceWorker } from "@/lib/push-client";

/** Registers /sw.js so Web Push notifications can be shown. */
export function ServiceWorkerRegister() {
  React.useEffect(() => {
    registerServiceWorker().catch((e) => console.warn("Service worker registration failed", e));
  }, []);
  return null;
}
