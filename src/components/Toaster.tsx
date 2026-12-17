"use client";

import * as React from "react";
import { subscribeToast, type ToastItem } from "@/lib/toast";
import { SymbolView } from "./SymbolView";

const STYLE = {
  successToast: { icon: "checkmark", color: "#58c5cc", ring: "border-accent-3 bg-accent-3/10", text: "text-accent-3" },
  errorToast: { icon: "xmark", color: "#ff5050", ring: "border-accent-1 bg-accent-1/10", text: "text-accent-1" },
  infoToast: { icon: "info", color: "#ff9100", ring: "border-accent-2 bg-accent-2/10", text: "text-accent-2" },
} as const;

/** Same look as the iOS app's toastConfig in app/_layout.tsx */
export function Toaster() {
  const [toast, setToast] = React.useState<ToastItem | null>(null);
  React.useEffect(() => subscribeToast(setToast), []);

  if (!toast) return null;
  const s = STYLE[toast.type] ?? STYLE.errorToast;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[100] flex justify-center"
      style={{ top: "max(env(safe-area-inset-top), 16px)" }}
    >
      <div
        key={toast.id}
        role="status"
        className="flex w-[90%] max-w-md animate-[toast-in_.25s_ease-out] items-center gap-3 rounded-3xl border-2 border-primary bg-background px-4 py-3"
      >
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${s.ring}`}>
          <SymbolView name={s.icon} tintColor={s.color} size={16} weight="bold" />
        </div>
        <div className="flex-1">
          <p className={`font-sans-semibold text-base ${s.text}`}>{toast.text1}</p>
          {toast.text2 ? (
            <p className="font-sans-regular text-sm text-text-primary">{toast.text2}</p>
          ) : null}
        </div>
      </div>
      <style>{`@keyframes toast-in{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
