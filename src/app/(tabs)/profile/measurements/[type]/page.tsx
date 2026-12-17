"use client";

import React from "react";
import { useParams } from "next/navigation";
import LineChartComponent from "@/components/LineChartComponent";
import { Field, inputClass, PrimaryButton, Sheet } from "@/components/Sheet";
import { Spinner } from "@/components/Spinner";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { fmt, useMeasurements } from "@/hooks/use-measurements";
import { chartLabel, dateInputToIso, longDate, toDateInput } from "@/lib/dates";
import { measurementType } from "@/lib/measurement-types";
import showToast from "@/lib/toast";

const RANGES = [
  { key: "1M", days: 31 },
  { key: "3M", days: 92 },
  { key: "6M", days: 183 },
  { key: "1Y", days: 366 },
  { key: "All", days: Infinity },
] as const;

export default function MeasurementDetail() {
  const { type } = useParams<{ type: string }>();
  const t = measurementType(type);
  const { items, byType, add, remove } = useMeasurements();
  const [range, setRange] = React.useState<(typeof RANGES)[number]["key"]>("All");
  const [adding, setAdding] = React.useState(false);
  const [now] = React.useState(() => Date.now());

  const all = React.useMemo(() => byType.get(type) ?? [], [byType, type]);
  const days = RANGES.find((r) => r.key === range)!.days;
  const shown = React.useMemo(
    () => (days === Infinity ? all : all.filter((m) => now - +new Date(m.date) <= days * 86400e3)),
    [all, days, now],
  );

  if (!t) {
    return (
      <>
        <StackHeader fallback="/profile/measurements" />
        <p className="px-4 font-sans-medium text-text-secondary">Unknown measurement.</p>
      </>
    );
  }

  const values = shown.map((m) => m.value);
  const start = shown[0];
  const current = shown[shown.length - 1];
  const change = start && current && shown.length > 1 ? current.value - start.value : null;

  return (
    <>
      <StackHeader fallback="/profile/measurements" />
      <div className="pb-tabbar px-4">
        <p className="animate-fade-up font-sans-semibold text-xs uppercase tracking-widest text-accent-2">{t.group}</p>
        <h1 className="animate-fade-up font-sans-heavy text-4xl text-text-primary">{t.label}</h1>
        <p className="mt-1 animate-fade-up font-sans-regular text-sm text-text-secondary">{t.hint}</p>

        {items === null ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : all.length === 0 ? (
          <div className="mt-8 flex animate-fade-up flex-col items-center rounded-3xl border-2 border-dashed border-primary px-6 py-10 text-center">
            <SymbolView name="scalemass.fill" tintColor="#3a3a3a" size={44} />
            <p className="mt-3 font-sans-bold text-lg text-text-primary">No entries yet</p>
            <p className="mt-1 font-sans-regular text-sm text-text-secondary">Add your first {t.label.toLowerCase()} to start the chart.</p>
            <div className="mt-5 w-full">
              <PrimaryButton onClick={() => setAdding(true)}>Add entry</PrimaryButton>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5 flex animate-fade-up items-end justify-between">
              <p className="font-sans-heavy text-5xl text-text-primary">
                {current ? fmt(current.value, t.step) : "—"}
                <span className="ml-1 font-sans-bold text-lg text-text-secondary">{t.unit}</span>
              </p>
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="pressable mb-1 flex items-center gap-1.5 rounded-full bg-accent-2 px-4 py-2.5"
              >
                <SymbolView name="plus" tintColor="#000" weight="bold" size={14} />
                <span className="font-sans-bold text-sm text-background">Add</span>
              </button>
            </div>
            {change !== null && (
              <p className="animate-fade-up font-sans-semibold text-sm text-text-secondary">
                <span className="text-text-primary">
                  {change > 0 ? "▲" : change < 0 ? "▼" : "•"} {fmt(Math.abs(change), t.step)} {t.unit}
                </span>{" "}
                {range === "All" ? "since you started" : `in the last ${range}`}
              </p>
            )}

            <div className="relative mt-5 grid grid-cols-5 rounded-full border border-primary bg-primary/40 p-1">
              <span
                aria-hidden
                className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-full bg-white transition-[translate] duration-300 ease-spring"
                style={{ translate: `${RANGES.findIndex((r) => r.key === range) * 100}% 0` }}
              />
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRange(r.key)}
                  className={`relative rounded-full py-1.5 font-sans-bold text-sm transition-colors duration-300 ${
                    range === r.key ? "text-background" : "text-text-primary"
                  }`}
                >
                  {r.key}
                </button>
              ))}
            </div>

            <div className="mt-5 animate-fade-up rounded-3xl border-2 border-primary bg-background/80 p-3">
              {shown.length > 1 ? (
                <LineChartComponent
                  key={range}
                  data={shown.map((m) => ({ label: chartLabel(m.date), value: m.value }))}
                  unit={t.unit}
                  fitDomain
                />
              ) : (
                <p className="px-2 py-10 text-center font-sans-regular text-sm text-text-secondary">
                  {shown.length === 1 ? "Add one more entry to draw the chart." : "No entries in this range."}
                </p>
              )}
            </div>

            {values.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: "Start", value: start!.value },
                  { label: "Lowest", value: Math.min(...values) },
                  { label: "Highest", value: Math.max(...values) },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-primary bg-primary/40 px-3 py-2.5 text-center">
                    <p className="font-sans-medium text-[11px] text-text-secondary">{s.label}</p>
                    <p className="font-sans-bold text-base text-text-primary">
                      {fmt(s.value, t.step)} <span className="text-xs text-text-secondary">{t.unit}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}

            <h2 className="mt-6 mb-2 font-sans-bold text-lg text-text-primary">History</h2>
            <ul className="flex flex-col gap-2">
              {[...all].reverse().map((m, i, arr) => {
                const prev = arr[i + 1];
                const d = prev ? m.value - prev.value : null;
                return (
                  <li key={m._id} className="flex animate-fade-up items-center gap-3 rounded-2xl border border-primary bg-primary/40 px-4 py-3">
                    <div className="flex-1">
                      <p className="font-sans-bold text-base text-text-primary">
                        {fmt(m.value, t.step)} {t.unit}
                        {d !== null && d !== 0 && (
                          <span className="ml-2 font-sans-semibold text-xs text-text-secondary">
                            {d > 0 ? "▲" : "▼"} {fmt(Math.abs(d), t.step)}
                          </span>
                        )}
                      </p>
                      <p className="font-sans-regular text-xs text-text-secondary">{longDate(m.date)}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete entry"
                      onClick={() => remove(m._id).catch(() => showToast("errorToast", "Cannot delete this entry."))}
                      className="relative flex size-7 items-center justify-center rounded-full bg-primary transition-transform after:absolute after:-inset-2 active:scale-90"
                    >
                      <SymbolView name="trash" tintColor="#ff5050" size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <AddEntrySheet
        open={adding}
        onClose={() => setAdding(false)}
        label={t.label}
        unit={t.unit}
        min={t.min}
        max={t.max}
        onSave={(date, value) => add(date, [{ type: t.key, value }])}
      />
    </>
  );
}

function AddEntrySheet({
  open,
  onClose,
  label,
  unit,
  min,
  max,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  unit: string;
  min: number;
  max: number;
  onSave: (date: string, value: number) => Promise<void>;
}) {
  const [value, setValue] = React.useState("");
  const [date, setDate] = React.useState(toDateInput);
  const [saving, setSaving] = React.useState(false);
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValue("");
      setDate(toDateInput());
    }
  }

  const save = async () => {
    const v = Number(value.replace(",", "."));
    if (!Number.isFinite(v) || v < min || v > max) return showToast("infoToast", `Enter a value between ${min} and ${max} ${unit}.`);
    setSaving(true);
    try {
      await onSave(dateInputToIso(date), v);
      showToast("successToast", `${label} saved.`);
      onClose();
    } catch (e) {
      showToast("errorToast", (e as Error).message || "Cannot save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Add ${label.toLowerCase()}`}
      footer={
        <PrimaryButton onClick={save} disabled={saving || !value}>
          {saving ? "Saving..." : "Save"}
        </PrimaryButton>
      }
    >
      <Field label={`${label} (${unit})`}>
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ""))}
          placeholder="0"
          className={`${inputClass} text-2xl`}
        />
      </Field>
      <Field label="Date">
        <input type="date" value={date} max={toDateInput()} onChange={(e) => setDate(e.target.value)} className={inputClass} />
      </Field>
    </Sheet>
  );
}
