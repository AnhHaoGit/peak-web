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
      if (chosen) props.onSelectExercise({ id: chosen.id, name: chosen.name });
    } else {
      props.onConfirm(pendingIds);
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
    <div className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto flex max-h-[92dvh] w-full max-w-md animate-[sheet-up_.25s_ease-out] flex-col rounded-t-[28px] border border-primary bg-background p-4"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 16px)" }}
      >
        <div className="mb-3 flex flex-row items-center justify-between">
          <h2 className="font-sans-semibold text-xl text-text-primary">
            {single ? "Select exercise" : "Choose exercises"}
          </h2>
          <button type="button" onClick={onClose} className="font-sans-semibold text-base text-accent-2">
            Close
          </button>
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
                className={`mb-3 w-full rounded-2xl border p-3 text-left ${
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
          className={`mt-4 rounded-full px-4 py-3 ${single && pendingIds.length === 0 ? "bg-primary opacity-50" : "bg-accent-2"}`}
        >
          <span className="font-sans-semibold text-base text-background">
            {single ? "Select exercise" : "Add selected exercises"}
          </span>
        </button>
      </div>
      <style>{`@keyframes sheet-up{from{transform:translateY(100%)}to{transform:none}}`}</style>
    </div>
  );
};

export default React.memo(ExercisesPickerModal);
