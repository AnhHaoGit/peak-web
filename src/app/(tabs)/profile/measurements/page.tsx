"use client";

import React from "react";
import Link from "next/link";
import { Field, inputClass, PrimaryButton, Sheet } from "@/components/Sheet";
import { Sparkline } from "@/components/Sparkline";
import { Spinner } from "@/components/Spinner";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { fmt, latestOf, useMeasurements } from "@/hooks/use-measurements";
import { dateInputToIso, shortDate, toDateInput } from "@/lib/dates";
import { bmiCategory, MEASUREMENT_GROUPS, MEASUREMENT_TYPES, measurementType } from "@/lib/measurement-types";
import showToast from "@/lib/toast";
import type { Measurement } from "@/lib/types";

export default function MeasurementsPage() {
  const { items, byType, add } = useMeasurements();
  const [logOpen, setLogOpen] = React.useState(false);

  const latest = (key: string) => latestOf(byType.get(key))?.value;
  const weight = latest("weight");
  const height = latest("height");
  const bmi = weight && height ? weight / (height / 100) ** 2 : null;
  const whr = latest("waist") && latest("hips") ? latest("waist")! / latest("hips")! : null;
  const whtr = latest("waist") && height ? latest("waist")! / height : null;
  const weightList = byType.get("weight") ?? [];
  const weightChange = weightList.length > 1 ? weightList[weightList.length - 1].value - weightList[0].value : null;

  return (
    <>
      <StackHeader fallback="/profile" />
      <div className="pb-tabbar px-4">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h1 className="animate-fade-up font-sans-heavy text-4xl text-text-primary">Measurements</h1>
            <p className="mt-1 animate-fade-up font-sans-regular text-sm text-text-secondary">Track how your body changes</p>
          </div>
          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className="pressable flex animate-pop items-center gap-1.5 rounded-full bg-accent-2 px-4 py-2.5"
          >
            <SymbolView name="plus" tintColor="#000" weight="bold" size={14} />
            <span className="font-sans-bold text-sm text-background">Log</span>
          </button>
        </div>

        {items === null ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : (
          <>
            {/* Overview */}
            <div
              className="stagger mb-6 animate-fade-up overflow-hidden rounded-3xl border-2 border-primary p-5"
              style={{ "--i": 1, background: "linear-gradient(150deg, rgba(255,145,0,.14), transparent 55%)" } as React.CSSProperties}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-sans-semibold text-xs uppercase tracking-widest text-accent-2">Body weight</p>
                  <p className="mt-1 font-sans-heavy text-5xl text-text-primary">
                    {weight ? fmt(weight) : "—"}
                    <span className="ml-1 font-sans-bold text-lg text-text-secondary">kg</span>
                  </p>
                  {weightChange !== null && (
                    <p className="mt-1 font-sans-semibold text-sm text-text-secondary">
                      <span className={weightChange === 0 ? "" : "text-text-primary"}>
                        {weightChange > 0 ? "▲" : weightChange < 0 ? "▼" : "•"} {fmt(Math.abs(weightChange))} kg
                      </span>{" "}
                      since {shortDate(weightList[0].date)}
                    </p>
                  )}
                </div>
                <Sparkline values={weightList.slice(-16).map((m) => m.value)} width={96} height={48} />
              </div>

              {bmi ? (
                <BmiGauge bmi={bmi} />
              ) : (
                <p className="mt-4 rounded-2xl bg-black/30 px-4 py-3 font-sans-regular text-sm text-text-secondary">
                  Log your weight and height to see your BMI.
                </p>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2">
                <Tile label="Body fat" value={latest("bodyFat") ? `${fmt(latest("bodyFat")!)}%` : "—"} />
                <Tile label="Waist / hip" value={whr ? whr.toFixed(2) : "—"} hint={whr ? whrLabel(whr) : undefined} />
                <Tile label="Waist / height" value={whtr ? whtr.toFixed(2) : "—"} hint={whtr ? (whtr < 0.5 ? "Healthy" : "High") : undefined} />
              </div>
            </div>

            {MEASUREMENT_GROUPS.map((group, gi) => (
              <section key={group} className="stagger mb-6 animate-fade-up" style={{ "--i": gi + 2 } as React.CSSProperties}>
                <h2 className="mb-2 font-sans-bold text-lg text-text-secondary">{group}</h2>
                <div className="overflow-hidden rounded-3xl border-2 border-primary bg-background/80">
                  {MEASUREMENT_TYPES.filter((t) => t.group === group).map((t, i) => (
                    <MeasurementRow key={t.key} typeKey={t.key} list={byType.get(t.key)} first={i === 0} />
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>

      <LogSheet open={logOpen} onClose={() => setLogOpen(false)} byType={byType} onSave={add} />
    </>
  );
}

function whrLabel(r: number) {
  return r < 0.9 ? "Low risk" : r < 1 ? "Moderate" : "High";
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-black/35 px-3 py-2.5">
      <p className="font-sans-medium text-[11px] text-text-secondary">{label}</p>
      <p className="font-sans-heavy text-lg text-text-primary">{value}</p>
      {hint && <p className="font-sans-medium text-[10px] text-text-secondary">{hint}</p>}
    </div>
  );
}

function BmiGauge({ bmi }: { bmi: number }) {
  const cat = bmiCategory(bmi);
  const pos = Math.min(100, Math.max(0, ((bmi - 15) / (35 - 15)) * 100));
  return (
    <div className="mt-4 rounded-2xl bg-black/35 px-4 py-3">
      <div className="flex items-baseline justify-between">
        <span className="font-sans-medium text-xs text-text-secondary">BMI</span>
        <span className="font-sans-bold text-sm" style={{ color: cat.color }}>
          {bmi.toFixed(1)} · {cat.label}
        </span>
      </div>
      <div className="relative mt-2 h-2 rounded-full" style={{ background: "linear-gradient(90deg,#58c5cc 0%,#58c5cc 17%,#4ade80 17%,#4ade80 50%,#ff9100 50%,#ff9100 75%,#ff5050 75%)" }}>
        <span
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-black bg-white transition-[left] duration-700 ease-spring"
          style={{ left: `${pos}%` }}
        />
      </div>
      <div className="relative mt-1 h-3 font-sans-medium text-[10px] text-text-secondary">
        {[15, 18.5, 25, 30, 35].map((v, i, arr) => (
          <span
            key={v}
            className="absolute"
            style={{
              left: `${((v - 15) / 20) * 100}%`,
              transform: i === 0 ? undefined : i === arr.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
            }}
          >
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

function MeasurementRow({ typeKey, list, first }: { typeKey: string; list?: Measurement[]; first: boolean }) {
  const t = measurementType(typeKey)!;
  const last = latestOf(list);
  const prev = list && list.length > 1 ? list[list.length - 2] : undefined;
  const delta = last && prev ? last.value - prev.value : null;
  return (
    <Link
      href={`/profile/measurements/${t.key}`}
      className={`flex items-center gap-3 px-4 py-3.5 transition-colors active:bg-primary/60 ${first ? "" : "border-t border-primary"}`}
    >
      <div className="min-w-0 flex-1">
        <p className="font-sans-semibold text-base text-text-primary">{t.label}</p>
        <p className="font-sans-regular text-xs text-text-secondary">
          {last ? `Updated ${shortDate(last.date)}` : "No entries yet"}
        </p>
      </div>
      {list && list.length > 1 && <Sparkline values={list.slice(-12).map((m) => m.value)} width={56} height={24} />}
      <div className="w-20 text-right">
        <p className="font-sans-bold text-base text-text-primary">
          {last ? fmt(last.value, t.step) : "—"}
          <span className="ml-0.5 font-sans-medium text-xs text-text-secondary">{last ? t.unit : ""}</span>
        </p>
        {delta !== null && delta !== 0 && (
          <p className="font-sans-semibold text-[11px] text-text-secondary">
            {delta > 0 ? "▲" : "▼"} {fmt(Math.abs(delta), t.step)}
          </p>
        )}
      </div>
      <SymbolView name="chevron.right" tintColor="#717171" size={13} />
    </Link>
  );
}

function LogSheet({
  open,
  onClose,
  byType,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  byType: Map<string, Measurement[]>;
  onSave: (date: string, entries: { type: string; value: number }[]) => Promise<void>;
}) {
  const [date, setDate] = React.useState(toDateInput);
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValues({});
      setDate(toDateInput());
    }
  }

  const filled = Object.entries(values).filter(([, v]) => v.trim() !== "");

  const save = async () => {
    const entries = filled.map(([type, v]) => ({ type, value: Number(v.replace(",", ".")) }));
    for (const e of entries) {
      const t = measurementType(e.type)!;
      if (!Number.isFinite(e.value) || e.value < t.min || e.value > t.max) {
        return showToast("infoToast", `${t.label} should be between ${t.min} and ${t.max} ${t.unit}.`);
      }
    }
    setSaving(true);
    try {
      await onSave(dateInputToIso(date), entries);
      showToast("successToast", `${entries.length} measurement${entries.length === 1 ? "" : "s"} saved.`);
      onClose();
    } catch (e) {
      showToast("errorToast", (e as Error).message || "Cannot save measurements.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Log measurements"
      footer={
        <PrimaryButton onClick={save} disabled={saving || filled.length === 0}>
          {saving ? "Saving..." : filled.length ? `Save ${filled.length} measurement${filled.length === 1 ? "" : "s"}` : "Enter at least one value"}
        </PrimaryButton>
      }
    >
      <Field label="Date">
        <input type="date" value={date} max={toDateInput()} onChange={(e) => setDate(e.target.value)} className={inputClass} />
      </Field>
      <p className="-mt-2 mb-4 font-sans-regular text-xs text-text-secondary">
        Fill in only what you measured today. Grey numbers are your last values.
      </p>
      {MEASUREMENT_GROUPS.map((group) => (
        <div key={group} className="mb-5">
          <h3 className="mb-2 font-sans-bold text-sm text-text-primary">{group}</h3>
          <div className="grid grid-cols-2 gap-2">
            {MEASUREMENT_TYPES.filter((t) => t.group === group).map((t) => {
              const last = latestOf(byType.get(t.key));
              return (
                <label key={t.key} className="block rounded-2xl border border-primary bg-primary/40 px-3 py-2 focus-within:border-accent-2">
                  <span className="block font-sans-medium text-[11px] text-text-secondary">{t.label}</span>
                  <span className="flex items-baseline gap-1">
                    <input
                      inputMode="decimal"
                      value={values[t.key] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [t.key]: e.target.value.replace(/[^\d.,]/g, "") }))}
                      placeholder={last ? fmt(last.value, t.step) : "—"}
                      className="w-full min-w-0 bg-transparent font-sans-bold text-lg text-text-primary outline-none placeholder:text-[#4a4a4a]"
                    />
                    <span className="font-sans-semibold text-xs text-text-secondary">{t.unit}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </Sheet>
  );
}
