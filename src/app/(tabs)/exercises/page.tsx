"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { EXERCISES } from "@/lib/exercises";

const PAGE_SIZE = 15;

export default function ExercisesScreen() {
  const [search, setSearch] = useState("");
  const [selectedTarget, setSelectedTarget] = useState("All");
  const [selectedEquipment, setSelectedEquipment] = useState("All");
  // Page number remembered per filter combination, so changing a filter starts at page 1.
  const [paging, setPaging] = useState({ key: "", page: 1 });

  const targetMuscles = useMemo(
    () => ["All", ...Array.from(new Set(EXERCISES.map((e) => e.targetMuscle).filter(Boolean)))],
    [],
  );
  const equipmentOptions = useMemo(
    () => ["All", ...Array.from(new Set(EXERCISES.flatMap((e) => e.equipment)))],
    [],
  );

  const filteredExercises = useMemo(() => {
    const query = search.trim().toLowerCase();
    return EXERCISES.filter(
      (e) =>
        (query.length === 0 || e.name.toLowerCase().includes(query)) &&
        (selectedTarget === "All" || e.targetMuscle === selectedTarget) &&
        (selectedEquipment === "All" || e.equipment.includes(selectedEquipment)),
    );
  }, [search, selectedTarget, selectedEquipment]);

  const filterKey = `${search}|${selectedTarget}|${selectedEquipment}`;
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: filterKey, page: p });

  const totalPages = Math.max(1, Math.ceil(filteredExercises.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedExercises = filteredExercises.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const goTo = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0 });
  };

  const chips = (items: string[], selected: string, onSelect: (v: string) => void, active: string) => (
    <div className="no-scrollbar mb-4 flex overflow-x-auto">
      {items.map((item) => {
        const isSelected = item === selected;
        return (
          <button
            type="button"
            key={item}
            onClick={() => onSelect(item)}
            className={`mr-2 shrink-0 rounded-full border px-3 py-2 ${isSelected ? active : "border-primary bg-background"}`}
          >
            <span className={`font-sans-medium text-sm ${isSelected ? "text-background" : "text-text-primary"}`}>{item}</span>
          </button>
        );
      })}
    </div>
  );

  const pagerButton = (label: string, onClick: () => void, disabled: boolean) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-full border border-primary px-3 py-2 disabled:opacity-60"
    >
      <span className="font-sans-semibold text-text-primary">{label}</span>
    </button>
  );

  return (
    <div className="pt-safe pb-tabbar px-4">
      <h1 className="mb-4 font-sans-bold text-3xl text-text-primary">Exercises</h1>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search exercises"
        className="mb-4 w-full rounded-2xl border border-primary bg-background px-4 py-3 font-sans-regular text-text-primary outline-none placeholder:text-[#7A7A7A]"
      />

      <p className="mb-2 font-sans-semibold text-base text-text-primary">Target muscle</p>
      {chips(targetMuscles, selectedTarget, setSelectedTarget, "border-accent-2 bg-accent-2")}

      <p className="mb-2 font-sans-semibold text-base text-text-primary">Equipment</p>
      {chips(equipmentOptions, selectedEquipment, setSelectedEquipment, "border-accent-1 bg-accent-1")}

      {pagedExercises.length === 0 ? (
        <div className="rounded-2xl border border-primary bg-background/70 p-4">
          <p className="font-sans-medium text-text-primary">No exercises match your filters.</p>
        </div>
      ) : (
        pagedExercises.map((item) => (
          <Link
            key={item.id}
            href={`/exercises/${item.id}`}
            className="mb-4 block animate-fade-up overflow-hidden rounded-3xl border border-primary bg-background/90 p-3 active:opacity-80 transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <div className="flex flex-row items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.img} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
              <div className="flex-1">
                <p className="font-sans-semibold text-lg text-text-primary">{item.name}</p>
                <p className="mt-1 font-sans-regular text-sm text-text-secondary">
                  Muscles: {item.targetMuscle}
                  {item.secondaryMuscles.length > 0 ? `, ${item.secondaryMuscles.join(", ")}` : ""}
                </p>
                <p className="font-sans-regular text-sm text-text-secondary">Type: {item.type}</p>
              </div>
            </div>
          </Link>
        ))
      )}

      <div className="mt-4 flex flex-row items-center justify-between rounded-2xl border border-primary bg-background/70 px-3 py-3">
        {pagerButton("First", () => goTo(1), safePage === 1)}
        <div className="flex flex-row items-center gap-2">
          {pagerButton("←", () => goTo(Math.max(1, safePage - 1)), safePage === 1)}
          <span className="font-sans-semibold text-text-primary">
            Page {safePage} of {totalPages}
          </span>
          {pagerButton("→", () => goTo(Math.min(totalPages, safePage + 1)), safePage === totalPages)}
        </div>
        {pagerButton("Last", () => goTo(totalPages), safePage === totalPages)}
      </div>
    </div>
  );
}
