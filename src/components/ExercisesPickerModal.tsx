"use client";

import React from "react";
import { EXERCISES } from "@/lib/exercises";

const PAGE = 30;

type Props =
  | {
      mode?: "multiple";
      visible: boolean;
      onClose: () => void;
      existingExerciseIds: number[];
      onConfirm: (selectedIds: number[]) => void;
    }
  | {
      mode: "single";
      visible: boolean;
      onClose: () => void;
      onSelectExercise: (chosen: { id: number; name: string }) => void;
    };

/**
 * Bottom-sheet exercise picker. "multiple" = ExercisesPickerModal,
 * "single" = ExercisePickerSingleModal from the iOS app.
 */
const ExercisesPickerModal = (props: Props) => (props.visible ? <PickerSheet {...props} /> : null);

const PickerSheet = (props: Props) => {
  const { onClose } = props;
  const single = props.mode === "single";
  const [exerciseSearch, setExerciseSearch] = React.useState("");
  const [selectedTarget, setSelectedTarget] = React.useState("All");
  const [selectedEquipment, setSelectedEquipment] = React.useState("All");
  const existing = props.mode !== "single" ? props.existingExerciseIds : null;
  const [pendingIds, setPendingIds] = React.useState<number[]>(() => existing ?? []);
  const [limit, setLimit] = React.useState(PAGE);
  const sentinel = React.useRef<HTMLDivElement>(null);

  // ---- open / close animation + drag-down-to-dismiss (like an iOS sheet) ----
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const backdropRef = React.useRef<HTMLDivElement>(null);
  const closingRef = React.useRef(false);
  const drag = React.useRef<{ y: number; t: number; dy: number } | null>(null);

  const setSheet = (y: number, animate: boolean) => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (!sheet || !backdrop) return;
    sheet.style.transition = animate ? "transform .38s var(--ease-ios)" : "none";
    sheet.style.transform = y ? `translate3d(0, ${y}px, 0)` : "";
    backdrop.style.transition = animate ? "opacity .38s var(--ease-ios)" : "none";
    backdrop.style.opacity = String(Math.max(0, 1 - y / (sheet.offsetHeight || 1)));
  };

  // Hand transform/opacity back to inline styles once the entrance animation ends
  const endAnimation = (e: React.AnimationEvent<HTMLElement>) => {
    if (e.target === e.currentTarget) e.currentTarget.style.animation = "none";
  };

  /** Slide the sheet away, then run `after` (defaults to onClose). */
  const requestClose = (after: () => void = onClose) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setSheet(sheetRef.current?.offsetHeight ?? 600, true);
    setTimeout(after, 300);
  };

  const onDragStart = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button")) return;
    drag.current = { y: e.clientY, t: e.timeStamp, dy: 0 };
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      // pointer already gone; dragging still works while it stays over the header
    }
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    // pulling up past the top only gives a little (rubber band)
    drag.current.dy = dy;
    setSheet(dy > 0 ? dy : -Math.sqrt(-dy) * 2, false);
  };
  const onDragEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const velocity = d.dy / Math.max(1, e.timeStamp - d.t); // px/ms
    if (d.dy > 140 || (d.dy > 60 && velocity > 0.5)) requestClose();
    else setSheet(0, true);
  };

  // Lock page scroll behind the sheet
  React.useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const targetMuscles = React.useMemo(
    () => ["All", ...Array.from(new Set(EXERCISES.map((e) => e.targetMuscle).filter(Boolean)))],
    [],
  );
  const equipmentOptions = React.useMemo(
    () => ["All", ...Array.from(new Set(EXERCISES.flatMap((e) => e.equipment)))],
    [],
  );

  const filteredExercises = React.useMemo(() => {
    const query = exerciseSearch.trim().toLowerCase();
    return EXERCISES.filter(
      (e) =>
        (query.length === 0 || e.name.toLowerCase().includes(query)) &&
        (selectedTarget === "All" || e.targetMuscle === selectedTarget) &&
        (selectedEquipment === "All" || e.equipment.includes(selectedEquipment)),
    );
  }, [exerciseSearch, selectedTarget, selectedEquipment]);

  React.useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setLimit((l) => l + PAGE);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [filteredExercises]);

  const pendingSet = React.useMemo(() => new Set(pendingIds), [pendingIds]);

  const toggle = (id: number) =>
    setPendingIds((cur) =>
      single ? [id] : cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );

  const handleConfirm = () => {
    if (props.mode === "single") {
      const chosen = EXERCISES.find((e) => e.id === pendingIds[0]);
      if (chosen) requestClose(() => props.onSelectExercise({ id: chosen.id, name: chosen.name }));
    } else {
      requestClose(() => props.onConfirm(pendingIds));
    }
  };

  const chip = (label: string, selected: boolean, onClick: () => void, color: "accent-1" | "accent-2") => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      className={`mr-2 shrink-0 rounded-full border px-3 py-2 ${
        selected
          ? color === "accent-2" ? "border-accent-2 bg-accent-2" : "border-accent-1 bg-accent-1"
          : "border-primary bg-background"
      }`}
    >
      <span className={`font-sans-medium text-sm ${selected ? "text-background" : "text-text-primary"}`}>{label}</span>
    </button>
  );

  return (
    <div data-ptr-ignore className="fixed inset-0 z-[60] flex flex-col justify-end" onClick={() => requestClose()}>
      <div ref={backdropRef} onAnimationEnd={endAnimation} className="absolute inset-0 animate-fade-in bg-black/50" />
      <div
        ref={sheetRef}
        onAnimationEnd={endAnimation}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative mx-auto flex max-h-[92dvh] w-full max-w-md animate-sheet-up flex-col rounded-t-[28px] border border-primary bg-background px-4 pb-4"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 16px)" }}
      >
        {/* grabber + header: drag down to dismiss */}
        <div
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          className="-mx-4 mb-3 cursor-grab touch-none px-4 pt-2"
        >
          <div className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-[#3a3a3a]" />
          <div className="flex flex-row items-center justify-between">
            <h2 className="font-sans-semibold text-xl text-text-primary">
              {single ? "Select exercise" : "Choose exercises"}
            </h2>
            <button type="button" onClick={() => requestClose()} className="pressable font-sans-semibold text-base text-accent-2">
              Close
            </button>
          </div>
        </div>

        <input
          value={exerciseSearch}
          onChange={(e) => {
            setExerciseSearch(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Search exercises"
          className="mb-3 rounded-2xl border border-primary bg-background px-4 py-3 font-sans-regular text-text-primary outline-none placeholder:text-[#7A7A7A]"
        />

        <div className="no-scrollbar mb-3 flex overflow-x-auto">
          {targetMuscles.map((t) => chip(t, t === selectedTarget, () => { setSelectedTarget(t); setLimit(PAGE); }, "accent-2"))}
        </div>
        <div className="no-scrollbar mb-3 flex overflow-x-auto">
          {equipmentOptions.map((eq) => chip(eq, eq === selectedEquipment, () => { setSelectedEquipment(eq); setLimit(PAGE); }, "accent-1"))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2" style={{ maxHeight: 320 }}>
          {filteredExercises.slice(0, limit).map((exercise) => {
            const selected = pendingSet.has(exercise.id);
            return (
              <button
                type="button"
                key={exercise.id}
                onClick={() => toggle(exercise.id)}
                className={`mb-3 w-full rounded-2xl border p-3 text-left transition-[background-color,border-color,transform] duration-200 active:scale-[0.98] ${
                  selected ? "border-accent-2 bg-accent-2/10" : "border-primary bg-background"
                }`}
              >
                <div className="flex flex-row items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={exercise.img} alt="" loading="lazy" className="h-15 w-15 shrink-0 rounded-xl object-cover" />
                  <div className="flex-1">
                    <p className="font-sans-semibold text-lg text-text-primary">{exercise.name}</p>
                    <p className="font-sans-regular text-sm text-text-secondary">
                      {exercise.targetMuscle}
                      {exercise.secondaryMuscles.length > 0 ? `, ${exercise.secondaryMuscles.join(", ")}` : ""}
                      {"  "}• {exercise.type}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
          <div ref={sentinel} className="h-1" />
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={single && pendingIds.length === 0}
          className={`pressable mt-4 rounded-full px-4 py-3 ${single && pendingIds.length === 0 ? "bg-primary opacity-50" : "bg-accent-2"}`}
        >
          <span className="font-sans-semibold text-base text-background">
            {single ? "Select exercise" : "Add selected exercises"}
          </span>
        </button>
      </div>
    </div>
  );
};

export default React.memo(ExercisesPickerModal);
