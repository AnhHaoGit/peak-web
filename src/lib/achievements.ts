import type { Achievement, AchievementKind } from "./types";

export type KindInfo = {
  label: string;
  /** what the number means, for the form */
  valueLabel: string;
  icon: string;
  color: string;
  /** for "time", smaller is better */
  lowerIsBetter?: boolean;
  presets: string[];
};

export const KINDS: Record<AchievementKind, KindInfo> = {
  weight: {
    label: "Heaviest lift",
    valueLabel: "Weight",
    icon: "dumbbell",
    color: "#ff9100",
    presets: ["Bench Press", "Back Squat", "Deadlift", "Overhead Press", "Barbell Row", "Weighted Pull-up"],
  },
  reps: {
    label: "Most reps",
    valueLabel: "Reps",
    icon: "number",
    color: "#58c5cc",
    presets: ["Push-ups", "Pull-ups", "Dips", "Sit-ups", "Burpees", "Bodyweight Squats"],
  },
  hold: {
    label: "Longest hold",
    valueLabel: "Duration",
    icon: "stopwatch",
    color: "#b18cff",
    presets: ["Plank", "Dead Hang", "Wall Sit", "L-sit", "Hollow Hold"],
  },
  time: {
    label: "Fastest time",
    valueLabel: "Time",
    icon: "clock.fill",
    color: "#4ade80",
    lowerIsBetter: true,
    presets: ["1 km Run", "5 km Run", "10 km Run", "2 km Row", "Half Marathon"],
  },
  distance: {
    label: "Longest distance",
    valueLabel: "Distance",
    icon: "flame.fill",
    color: "#ff5050",
    presets: ["Running", "Cycling", "Swimming", "Walking", "Rowing"],
  },
  custom: {
    label: "Custom",
    valueLabel: "Value",
    icon: "medal.fill",
    color: "#f5c542",
    presets: [],
  },
};

export const KIND_ORDER: AchievementKind[] = ["weight", "reps", "hold", "time", "distance", "custom"];

export function formatDuration(totalSeconds: number) {
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

const num = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(v < 10 ? 2 : 1).replace(/\.?0+$/, ""));

/** Main number and its unit, e.g. { value: "100", unit: "kg", extra: "× 5" } */
export function formatValue(a: Pick<Achievement, "kind" | "value" | "reps" | "unit">) {
  switch (a.kind) {
    case "weight":
      return { value: num(a.value), unit: "kg", extra: a.reps ? `× ${a.reps}` : "" };
    case "reps":
      return { value: num(a.value), unit: a.value === 1 ? "rep" : "reps", extra: "" };
    case "hold":
    case "time":
      return { value: formatDuration(a.value), unit: a.value >= 3600 ? "h:m:s" : "min", extra: "" };
    case "distance":
      return { value: num(a.value), unit: "km", extra: "" };
    default:
      return { value: num(a.value), unit: a.unit ?? "", extra: "" };
  }
}

export const formatValueText = (a: Pick<Achievement, "kind" | "value" | "reps" | "unit">) => {
  const f = formatValue(a);
  return [f.value, f.unit === "min" || f.unit === "h:m:s" ? "" : f.unit, f.extra].filter(Boolean).join(" ");
};

/** Estimated one-rep max (Epley), for lifts done for more than one rep. */
export const estimatedOneRepMax = (weight: number, reps?: number | null) =>
  reps && reps > 1 ? Math.round(weight * (1 + reps / 30) * 10) / 10 : null;

export const isBetter = (kind: AchievementKind, a: number, b: number) =>
  KINDS[kind].lowerIsBetter ? a < b : a > b;

export type RecordGroup = {
  key: string;
  kind: AchievementKind;
  title: string;
  /** oldest first */
  entries: Achievement[];
  best: Achievement;
  latest: Achievement;
  /** ids of entries that set a new best when they were logged */
  prIds: Set<string>;
  /** % from the first entry to the best (positive = better) */
  improvement: number | null;
};

export function groupRecords(items: Achievement[]): RecordGroup[] {
  const map = new Map<string, Achievement[]>();
  for (const a of items) {
    const key = `${a.kind}:${a.title.trim().toLowerCase()}`;
    map.set(key, [...(map.get(key) ?? []), a]);
  }
  const groups: RecordGroup[] = [];
  for (const [key, list] of map) {
    const entries = [...list].sort((a, b) => +new Date(a.date) - +new Date(b.date) || +new Date(a.createdAt) - +new Date(b.createdAt));
    const kind = entries[0].kind;
    const prIds = new Set<string>();
    let best = entries[0];
    prIds.add(best._id);
    for (const e of entries.slice(1)) {
      if (isBetter(kind, e.value, best.value)) {
        best = e;
        prIds.add(e._id);
      }
    }
    const first = entries[0];
    const improvement =
      entries.length > 1 && first.value > 0
        ? ((KINDS[kind].lowerIsBetter ? first.value - best.value : best.value - first.value) / first.value) * 100
        : null;
    groups.push({ key, kind, title: entries[entries.length - 1].title, entries, best, latest: entries[entries.length - 1], prIds, improvement });
  }
  return groups.sort((a, b) => +new Date(b.latest.date) - +new Date(a.latest.date));
}
