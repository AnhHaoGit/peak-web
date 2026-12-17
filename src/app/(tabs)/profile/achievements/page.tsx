"use client";

import React from "react";
import ExercisesPickerModal from "@/components/ExercisesPickerModal";
import LineChartComponent from "@/components/LineChartComponent";
import { Field, inputClass, PrimaryButton, Sheet } from "@/components/Sheet";
import { Sparkline } from "@/components/Sparkline";
import { Spinner } from "@/components/Spinner";
import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";
import { useAuth } from "@/context/auth";
import {
  estimatedOneRepMax,
  formatValue,
  formatValueText,
  groupRecords,
  isBetter,
  KIND_ORDER,
  KINDS,
  type RecordGroup,
} from "@/lib/achievements";
import { BASE_URL } from "@/lib/constants";
import { chartLabel, dateInputToIso, longDate, shortDate, toDateInput } from "@/lib/dates";
import showToast from "@/lib/toast";
import type { Achievement, AchievementKind } from "@/lib/types";

const API = `${BASE_URL}/api/database/achievements`;
const MONTH_MS = 30 * 86400e3;

type Draft = { kind: AchievementKind; title: string; exerciseId: number | null };

export default function AchievementsPage() {
  const { user, fetchWithAuth } = useAuth();
  const [items, setItems] = React.useState<Achievement[] | null>(null);
  const [filter, setFilter] = React.useState<AchievementKind | "all">("all");
  const [openKey, setOpenKey] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [celebrate, setCelebrate] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user) return;
    fetchWithAuth(API, { method: "GET" })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        setItems(await r.json());
      })
      .catch(() => {
        setItems([]);
        showToast("errorToast", "Cannot load achievements. Check your internet connection.");
      });
  }, [user, fetchWithAuth]);

  const groups = React.useMemo(() => groupRecords(items ?? []), [items]);
  const shown = filter === "all" ? groups : groups.filter((g) => g.kind === filter);
  const kindsPresent = KIND_ORDER.filter((k) => groups.some((g) => g.kind === k));
  const open = groups.find((g) => g.key === openKey) ?? null;

  const [now] = React.useState(() => Date.now());
  const stats = React.useMemo(() => {
    const prs = groups.flatMap((g) => g.entries.filter((e) => g.prIds.has(e._id)));
    const recent = prs.filter((e) => now - +new Date(e.date) < MONTH_MS);
    const latest = [...prs].sort((a, b) => +new Date(b.date) - +new Date(a.date))[0];
    return { records: groups.length, recent: recent.length, entries: items?.length ?? 0, latest };
  }, [groups, items, now]);

  const handleSaved = (saved: Achievement) => {
    const before = groups.find(
      (g) => g.kind === saved.kind && g.title.toLowerCase() === saved.title.trim().toLowerCase(),
    );
    const isPr = !before || isBetter(saved.kind, saved.value, before.best.value);
    setItems((cur) => [saved, ...(cur ?? [])]);
    setDraft(null);
    if (isPr) {
      const key = `${saved.kind}:${saved.title.trim().toLowerCase()}`;
      setCelebrate(key);
      setTimeout(() => setCelebrate(null), 2400);
      showToast("successToast", before ? "New personal record! Keep climbing." : "Record saved. Now go beat it!");
    } else {
      showToast("successToast", "Attempt logged.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const r = await fetchWithAuth(API, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _id: id }),
      });
      if (!r.ok) throw new Error();
      setItems((cur) => (cur ?? []).filter((a) => a._id !== id));
    } catch {
      showToast("errorToast", "Cannot delete this entry. Try again later.");
    }
  };

  return (
    <>
      <StackHeader fallback="/profile" />
      <div className="pb-tabbar px-4">
        {/* Hero */}
        <div className="relative flex flex-col items-center pt-2 pb-6">
          <div
            aria-hidden
            className="absolute top-0 h-40 w-40 rounded-full opacity-60 blur-3xl"
            style={{ background: "radial-gradient(circle, #ff9100 0%, transparent 70%)" }}
          />
          <div className="relative animate-pop">
            <SymbolView name="medal.fill" tintColor="#ffb347" weight="bold" size={84} />
          </div>
          <h1 className="relative mt-3 animate-fade-up font-sans-heavy text-4xl text-text-primary">Achievements</h1>
          <p className="relative mt-1 animate-fade-up font-sans-regular text-sm text-text-secondary">
            Your personal records, all in one place
          </p>
        </div>

        {/* Stats */}
        <div className="stagger mb-6 grid animate-fade-up grid-cols-3 gap-2" style={{ "--i": 1 } as React.CSSProperties}>
          {[
            { label: "Records", value: stats.records },
            { label: "PRs this month", value: stats.recent },
            { label: "Entries", value: stats.entries },
          ].map((s) => (
            <div key={s.label} className="rounded-3xl border-2 border-primary bg-primary/40 px-3 py-3 text-center">
              <div className="font-sans-heavy text-2xl text-text-primary">{s.value}</div>
              <div className="font-sans-medium text-[11px] text-text-secondary">{s.label}</div>
            </div>
          ))}
        </div>

        {stats.latest && (
          <div
            className="stagger mb-6 flex animate-fade-up items-center gap-3 overflow-hidden rounded-3xl border-2 p-4"
            style={{
              "--i": 2,
              borderColor: "#ff910055",
              background: "linear-gradient(135deg, rgba(255,145,0,.18), rgba(255,80,80,.06) 60%, transparent)",
            } as React.CSSProperties}
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-accent-2/20">
              <SymbolView name="flame.fill" tintColor="#ff9100" size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-sans-medium text-xs uppercase tracking-wider text-accent-2">Latest PR</p>
              <p className="truncate font-sans-bold text-lg text-text-primary">{stats.latest.title}</p>
            </div>
            <div className="text-right">
              <p className="font-sans-heavy text-lg text-text-primary">{formatValueText(stats.latest)}</p>
              <p className="font-sans-regular text-xs text-text-secondary">{shortDate(stats.latest.date)}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        {kindsPresent.length > 1 && (
          <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
            {(["all", ...kindsPresent] as const).map((k) => {
              const active = filter === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`pressable shrink-0 rounded-full border px-4 py-2 font-sans-semibold text-sm transition-colors ${
                    active ? "border-white bg-white text-background" : "border-primary bg-primary/40 text-text-primary"
                  }`}
                >
                  {k === "all" ? "All" : KINDS[k].label}
                </button>
              );
            })}
          </div>
        )}

        {/* Records */}
        {items === null ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : groups.length === 0 ? (
          <div className="flex animate-fade-up flex-col items-center rounded-3xl border-2 border-dashed border-primary px-6 py-10 text-center">
            <SymbolView name="medal.fill" tintColor="#3a3a3a" size={48} />
            <p className="mt-3 font-sans-bold text-lg text-text-primary">No records yet</p>
            <p className="mt-1 font-sans-regular text-sm text-text-secondary">
              Log your best bench press, most push-ups or fastest 5K and watch them climb.
            </p>
            <div className="mt-5 w-full">
              <PrimaryButton onClick={() => setDraft({ kind: "weight", title: "", exerciseId: null })}>
                Log your first record
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {shown.map((g, i) => (
              <RecordCard
                key={g.key}
                group={g}
                index={i}
                celebrate={celebrate === g.key}
                onOpen={() => setOpenKey(g.key)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating add button */}
      {groups.length > 0 && (
        <button
          type="button"
          aria-label="Log a record"
          onClick={() => setDraft({ kind: filter === "all" ? "weight" : filter, title: "", exerciseId: null })}
          className="fixed z-40 flex size-14 animate-pop items-center justify-center rounded-full bg-accent-2 shadow-[0_8px_30px_rgba(255,145,0,.45)] transition-transform duration-200 ease-spring active:scale-90"
          style={{ right: "max(calc((100vw - 28rem) / 2 + 20px), 20px)", bottom: "calc(max(env(safe-area-inset-bottom), 20px) + 84px)" }}
        >
          <SymbolView name="plus" tintColor="#000" weight="bold" size={26} />
        </button>
      )}

      <RecordSheet
        group={open}
        onClose={() => setOpenKey(null)}
        onDelete={handleDelete}
        onLogAgain={(g) => {
          setOpenKey(null);
          setDraft({ kind: g.kind, title: g.title, exerciseId: g.latest.exerciseId ?? null });
        }}
      />
      <AddRecordSheet draft={draft} onClose={() => setDraft(null)} onSaved={handleSaved} />
    </>
  );
}

function RecordCard({
  group: g,
  index,
  celebrate,
  onOpen,
}: {
  group: RecordGroup;
  index: number;
  celebrate: boolean;
  onOpen: () => void;
}) {
  const info = KINDS[g.kind];
  const best = formatValue(g.best);
  const [now] = React.useState(() => Date.now());
  const isNew = now - +new Date(g.best.date) < MONTH_MS;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="stagger relative w-full animate-fade-up overflow-hidden rounded-3xl border-2 border-primary bg-background/80 p-4 text-left transition-transform duration-200 ease-ios active:scale-[0.98]"
      style={{ "--i": Math.min(index, 8) + 3 } as React.CSSProperties}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full opacity-25 blur-2xl"
        style={{ background: info.color }}
      />
      {celebrate && (
        <div aria-hidden className="pointer-events-none absolute inset-0 animate-fade-in rounded-3xl border-2" style={{ borderColor: info.color }} />
      )}
      <div className="relative flex items-start gap-3">
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl"
          style={{ background: `${info.color}22`, boxShadow: `inset 0 0 0 1px ${info.color}55` }}
        >
          <SymbolView name={info.icon} tintColor={info.color} weight="bold" size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-sans-bold text-lg text-text-primary">{g.title}</p>
            {isNew && (
              <span className={`${celebrate ? "animate-pop" : ""} shrink-0 rounded-full bg-accent-2 px-2 py-0.5 font-sans-bold text-[10px] text-background`}>
                NEW PR
              </span>
            )}
          </div>
          <p className="font-sans-medium text-xs text-text-secondary">
            {info.label} · {g.entries.length} {g.entries.length === 1 ? "entry" : "entries"}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-sans-heavy text-2xl leading-none text-text-primary">
            {best.value}
            <span className="ml-1 font-sans-semibold text-sm text-text-secondary">{best.unit === "min" ? "" : best.unit}</span>
          </p>
          {best.extra && <p className="mt-0.5 font-sans-semibold text-xs text-text-secondary">{best.extra}</p>}
        </div>
      </div>
      <div className="relative mt-3 flex items-end justify-between">
        <div className="flex items-center gap-2">
          {g.improvement !== null && g.improvement > 0 ? (
            <span className="rounded-full bg-[#4ade80]/15 px-2.5 py-1 font-sans-bold text-xs text-[#4ade80]">
              ▲ {g.improvement.toFixed(g.improvement < 10 ? 1 : 0)}%
            </span>
          ) : (
            <span className="rounded-full bg-primary px-2.5 py-1 font-sans-semibold text-xs text-text-secondary">First record</span>
          )}
          <span className="font-sans-regular text-xs text-text-secondary">Best on {shortDate(g.best.date)}</span>
        </div>
        <Sparkline values={g.entries.map((e) => e.value)} color={info.color} />
      </div>
    </button>
  );
}

function RecordSheet({
  group,
  onClose,
  onDelete,
  onLogAgain,
}: {
  group: RecordGroup | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  onLogAgain: (g: RecordGroup) => void;
}) {
  // keep showing the last group while the sheet slides away
  const [last, setLast] = React.useState(group);
  if (group && group !== last) setLast(group);
  const g = group ?? last;
  if (!g) return null;
  const info = KINDS[g.kind];
  const best = formatValue(g.best);
  const orm = g.kind === "weight" ? estimatedOneRepMax(g.best.value, g.best.reps) : null;
  const chartUnit =
    g.kind === "weight" ? "kg" : g.kind === "distance" ? "km" : g.kind === "reps" ? "reps" : g.kind === "custom" ? (g.best.unit ?? "") : "s";

  return (
    <Sheet
      open={!!group}
      onClose={onClose}
      title={g.title}
      footer={<PrimaryButton onClick={() => onLogAgain(g)}>Log a new attempt</PrimaryButton>}
    >
      <div
        className="mb-5 rounded-3xl p-5 text-center"
        style={{ background: `linear-gradient(160deg, ${info.color}33, transparent 70%)`, boxShadow: `inset 0 0 0 1px ${info.color}44` }}
      >
        <p className="font-sans-semibold text-xs uppercase tracking-widest" style={{ color: info.color }}>
          Personal best · {info.label}
        </p>
        <p className="mt-2 font-sans-heavy text-5xl text-text-primary">
          {best.value}
          <span className="ml-1.5 font-sans-bold text-xl text-text-secondary">{best.unit === "min" ? "" : best.unit}</span>
        </p>
        {best.extra && <p className="font-sans-bold text-lg text-text-secondary">{best.extra}</p>}
        <p className="mt-1 font-sans-regular text-sm text-text-secondary">{longDate(g.best.date)}</p>
        {orm && (
          <p className="mx-auto mt-3 w-fit rounded-full bg-black/40 px-3 py-1 font-sans-semibold text-xs text-text-primary">
            Estimated 1RM: {orm} kg
          </p>
        )}
      </div>

      {g.entries.length > 1 && (
        <div className="mb-5">
          <h3 className="mb-2 font-sans-bold text-base text-text-primary">Progress</h3>
          <LineChartComponent data={g.entries.map((e) => ({ label: chartLabel(e.date), value: e.value }))} unit={chartUnit} fitDomain />
        </div>
      )}

      <h3 className="mb-2 font-sans-bold text-base text-text-primary">History</h3>
      <ul className="flex flex-col gap-2">
        {[...g.entries].reverse().map((e) => (
          <li key={e._id} className="flex items-center gap-3 rounded-2xl border border-primary bg-primary/40 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-sans-bold text-base text-text-primary">
                {formatValueText(e)}
                {g.prIds.has(e._id) && (
                  <span
                    className="ml-2 rounded-full px-2 py-0.5 align-middle font-sans-bold text-[10px] text-background"
                    style={{ background: info.color }}
                  >
                    PR
                  </span>
                )}
              </p>
              <p className="font-sans-regular text-xs text-text-secondary">
                {longDate(e.date)}
                {e.note ? ` · ${e.note}` : ""}
              </p>
            </div>
            <button
              type="button"
              aria-label="Delete entry"
              onClick={() => onDelete(e._id)}
              className="relative flex size-7 items-center justify-center rounded-full bg-primary transition-transform after:absolute after:-inset-2 active:scale-90"
            >
              <SymbolView name="trash" tintColor="#ff5050" size={14} />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

function AddRecordSheet({
  draft,
  onClose,
  onSaved,
}: {
  draft: Draft | null;
  onClose: () => void;
  onSaved: (a: Achievement) => void;
}) {
  const { fetchWithAuth } = useAuth();
  const [form, setForm] = React.useState(() => emptyForm(draft));
  const [lastDraft, setLastDraft] = React.useState(draft);
  const [picker, setPicker] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  if (draft && draft !== lastDraft) {
    setLastDraft(draft);
    setForm(emptyForm(draft));
  }

  const info = KINDS[form.kind];
  const set = (patch: Partial<ReturnType<typeof emptyForm>>) => setForm((f) => ({ ...f, ...patch }));

  const n = (s: string) => Number(s.replace(",", "."));
  const value =
    form.kind === "hold" || form.kind === "time"
      ? n(form.h || "0") * 3600 + n(form.m || "0") * 60 + n(form.s || "0")
      : n(form.value);

  const save = async () => {
    if (!form.title.trim()) return showToast("infoToast", "What is this record for? Add a name.");
    if (!Number.isFinite(value) || value <= 0) return showToast("infoToast", `Enter a valid ${info.valueLabel.toLowerCase()}.`);
    if (form.kind === "custom" && !form.unit.trim()) return showToast("infoToast", "Add a unit, e.g. kg, m or laps.");
    setSaving(true);
    try {
      const r = await fetchWithAuth(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: form.kind,
          title: form.title.trim(),
          exerciseId: form.exerciseId,
          value,
          reps: form.kind === "weight" && form.reps ? Number(form.reps) : null,
          unit: form.unit,
          date: dateInputToIso(form.date),
          note: form.note,
        }),
      });
      if (!r.ok) throw new Error();
      onSaved(await r.json());
    } catch {
      showToast("errorToast", "Cannot save this record. Try again later.");
    } finally {
      setSaving(false);
    }
  };

  const numberInput = (key: "value" | "reps" | "h" | "m" | "s", placeholder: string, suffix: string, decimal = true) => (
    <div className="relative min-w-0 flex-1">
      <input
        inputMode={decimal ? "decimal" : "numeric"}
        value={form[key]}
        onChange={(e) => set({ [key]: e.target.value.replace(/[^\d.,]/g, "") })}
        placeholder={placeholder}
        aria-label={suffix || "value"}
        className={`${inputClass} pr-12 text-lg`}
      />
      <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-sans-semibold text-sm text-text-secondary">
        {suffix}
      </span>
    </div>
  );

  return (
    <>
      <Sheet
        open={!!draft && !picker}
        onClose={onClose}
        title="New record"
        footer={
          <PrimaryButton onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save record"}
          </PrimaryButton>
        }
      >
        <Field label="Type" group>
          <div className="grid grid-cols-3 gap-2">
            {KIND_ORDER.map((k) => {
              const active = form.kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => set({ kind: k, title: active ? form.title : "", exerciseId: null })}
                  className="pressable flex flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3 transition-colors"
                  style={{
                    borderColor: active ? KINDS[k].color : "#181818",
                    background: active ? `${KINDS[k].color}1f` : "rgba(24,24,24,.4)",
                  }}
                >
                  <SymbolView name={KINDS[k].icon} tintColor={active ? KINDS[k].color : "#bdbdbd"} weight="bold" size={20} />
                  <span className="text-center font-sans-semibold text-[11px] leading-tight text-text-primary">{KINDS[k].label}</span>
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="Record for">
          <input
            value={form.title}
            onChange={(e) => set({ title: e.target.value, exerciseId: null })}
            placeholder={info.presets[0] ? `e.g. ${info.presets[0]}` : "e.g. Box jump height"}
            className={inputClass}
            maxLength={80}
          />
        </Field>
        <div className="no-scrollbar -mx-5 -mt-2 mb-4 flex gap-2 overflow-x-auto px-5">
          {info.presets.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => set({ title: p, exerciseId: null })}
              className={`pressable shrink-0 rounded-full border px-3 py-1.5 font-sans-medium text-xs ${
                form.title === p ? "border-accent-2 bg-accent-2/15 text-accent-2" : "border-primary text-text-primary"
              }`}
            >
              {p}
            </button>
          ))}
          {(form.kind === "weight" || form.kind === "reps" || form.kind === "hold") && (
            <button
              type="button"
              onClick={() => setPicker(true)}
              className="pressable flex shrink-0 items-center gap-1 rounded-full border border-dashed border-text-secondary px-3 py-1.5 font-sans-medium text-xs text-text-primary"
            >
              <SymbolView name="line.3.horizontal" size={11} /> Exercise library
            </button>
          )}
        </div>

        <Field label={info.valueLabel} group>
          <div className="flex gap-2">
            {form.kind === "weight" && (
              <>
                {numberInput("value", "100", "kg")}
                {numberInput("reps", "1", "reps", false)}
              </>
            )}
            {form.kind === "reps" && numberInput("value", "50", "reps", false)}
            {(form.kind === "hold" || form.kind === "time") && (
              <>
                {form.kind === "time" && numberInput("h", "0", "h", false)}
                {numberInput("m", "0", "min", false)}
                {numberInput("s", "0", "sec")}
              </>
            )}
            {form.kind === "distance" && numberInput("value", "5", "km")}
            {form.kind === "custom" && (
              <>
                {numberInput("value", "0", "")}
                <input
                  value={form.unit}
                  onChange={(e) => set({ unit: e.target.value })}
                  placeholder="unit"
                  aria-label="unit"
                  maxLength={16}
                  className={`${inputClass} w-28 flex-none`}
                />
              </>
            )}
          </div>
        </Field>
        {form.kind === "weight" && value > 0 && Number(form.reps) > 1 && (
          <p className="-mt-2 mb-4 font-sans-medium text-xs text-text-secondary">
            Estimated 1RM: <span className="text-text-primary">{estimatedOneRepMax(value, Number(form.reps))} kg</span>
          </p>
        )}

        <Field label="Date">
          <input type="date" value={form.date} max={toDateInput()} onChange={(e) => set({ date: e.target.value })} className={inputClass} />
        </Field>

        <Field label="Note (optional)">
          <textarea
            value={form.note}
            onChange={(e) => set({ note: e.target.value })}
            placeholder="How did it feel? Belt, pause reps, conditions..."
            rows={2}
            maxLength={280}
            className={`${inputClass} resize-none`}
          />
        </Field>
      </Sheet>

      <ExercisesPickerModal
        mode="single"
        visible={picker}
        onClose={() => setPicker(false)}
        onSelectExercise={(ex) => {
          set({ title: ex.name, exerciseId: ex.id });
          setPicker(false);
        }}
      />
    </>
  );
}

function emptyForm(draft: Draft | null) {
  return {
    kind: draft?.kind ?? ("weight" as AchievementKind),
    title: draft?.title ?? "",
    exerciseId: draft?.exerciseId ?? null,
    value: "",
    reps: "",
    h: "",
    m: "",
    s: "",
    unit: "",
    date: toDateInput(),
    note: "",
  };
}
