"use client";

import React from "react";
import { createPortal } from "react-dom";
import { lockScroll } from "@/lib/scroll-lock";

/**
 * iOS-style bottom sheet: slides up, drag the top bar down to dismiss,
 * tap outside to close. Rendered in a portal so page transforms never move it.
 */
export function Sheet({
  open,
  onClose,
  title,
  action,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** optional button on the right of the title */
  action?: React.ReactNode;
  children: React.ReactNode;
  /** pinned under the scrolling content (e.g. a Save button) */
  footer?: React.ReactNode;
}) {
  const [mounted, setMounted] = React.useState(open);
  if (open && !mounted) setMounted(true);

  const sheetRef = React.useRef<HTMLDivElement>(null);
  const backdropRef = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ y: number; t: number; dy: number } | null>(null);

  const setPos = React.useCallback((y: number, animate: boolean) => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (!sheet || !backdrop) return;
    sheet.style.animation = "none";
    backdrop.style.animation = "none";
    sheet.style.transition = animate ? "transform .36s var(--ease-ios)" : "none";
    backdrop.style.transition = animate ? "opacity .36s var(--ease-ios)" : "none";
    sheet.style.transform = y ? `translate3d(0, ${y}px, 0)` : "";
    backdrop.style.opacity = String(Math.max(0, 1 - y / (sheet.offsetHeight || 1)));
  }, []);

  // Close: slide out, then unmount
  React.useEffect(() => {
    if (open || !mounted) return;
    setPos(sheetRef.current?.offsetHeight ?? 800, true);
    const t = setTimeout(() => setMounted(false), 320);
    return () => clearTimeout(t);
  }, [open, mounted, setPos]);

  // Lock the page behind and close on Escape
  React.useEffect(() => {
    if (!mounted) return;
    const unlock = lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [mounted, onClose]);

  if (!mounted) return null;

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button, a, input")) return;
    drag.current = { y: e.clientY, t: e.timeStamp, dy: 0 };
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      /* pointer already released */
    }
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    drag.current.dy = dy;
    setPos(dy > 0 ? dy : -Math.sqrt(-dy) * 2, false);
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const velocity = d.dy / Math.max(1, e.timeStamp - d.t);
    if (d.dy > 140 || (d.dy > 60 && velocity > 0.5)) onClose();
    else setPos(0, true);
  };

  return createPortal(
    <div data-ptr-ignore className="fixed inset-0 z-[70] flex flex-col justify-end" onClick={onClose}>
      <div ref={backdropRef} className="absolute inset-0 animate-fade-in bg-black/60" />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="relative mx-auto flex max-h-[90dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-[28px] border border-primary bg-[#0b0b0b]"
      >
        <div
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="cursor-grab touch-none px-5 pt-2 pb-3"
        >
          <div className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-[#3a3a3a]" />
          <div className="flex min-h-8 flex-row items-center justify-between gap-3">
            <h2 className="font-sans-bold text-xl text-text-primary">{title}</h2>
            {action ?? (
              <button type="button" onClick={onClose} className="pressable font-sans-semibold text-base text-accent-2">
                Close
              </button>
            )}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
        {footer && (
          <div className="border-t border-primary px-5 pt-3" style={{ paddingBottom: "max(env(safe-area-inset-bottom), 16px)" }}>
            {footer}
          </div>
        )}
        {!footer && <div style={{ height: "env(safe-area-inset-bottom)" }} />}
      </div>
    </div>,
    document.body,
  );
}

/** Field label + control, the look shared by every form in sheets. */
export function Field({
  label,
  children,
  hint,
  group,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  /** set for button groups: a <label> would forward taps to the first button */
  group?: boolean;
}) {
  const inner = (
    <>
      <span className="mb-1.5 block font-sans-semibold text-sm text-text-secondary">{label}</span>
      {children}
      {hint && <span className="mt-1 block font-sans-regular text-xs text-text-secondary">{hint}</span>}
    </>
  );
  return group ? (
    <div role="group" aria-label={label} className="mb-4 block">
      {inner}
    </div>
  ) : (
    <label className="mb-4 block">{inner}</label>
  );
}

export const inputClass =
  "w-full rounded-2xl border border-primary bg-primary/60 px-4 py-3 font-sans-medium text-text-primary outline-none transition-colors placeholder:text-[#5a5a5a] focus:border-accent-2";

export function PrimaryButton({
  children,
  onClick,
  disabled,
  tone = "accent",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "accent" | "danger" | "white";
  type?: "button" | "submit";
}) {
  const bg = tone === "danger" ? "bg-accent-1" : tone === "white" ? "bg-white" : "bg-accent-2";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`pressable w-full rounded-full px-4 py-3.5 font-sans-bold text-base text-background disabled:opacity-40 ${bg}`}
    >
      {children}
    </button>
  );
}
