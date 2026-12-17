// Body measurements commonly tracked in strength & physique training.
// Circumferences follow standard tape-measure sites (ACE / ISAK guidance).

export type MeasurementGroup = "Body composition" | "Upper body" | "Core" | "Lower body" | "Health";

export type MeasurementType = {
  key: string;
  label: string;
  unit: string;
  group: MeasurementGroup;
  /** how to measure, shown on the detail screen */
  hint: string;
  min: number;
  max: number;
  step: number;
};

export const MEASUREMENT_TYPES: MeasurementType[] = [
  { key: "weight", label: "Weight", unit: "kg", group: "Body composition", hint: "Morning, after the bathroom, before eating.", min: 20, max: 400, step: 0.1 },
  { key: "height", label: "Height", unit: "cm", group: "Body composition", hint: "Barefoot, back against a wall.", min: 80, max: 260, step: 0.5 },
  { key: "bodyFat", label: "Body fat", unit: "%", group: "Body composition", hint: "Smart scale, calipers or DEXA — use the same method each time.", min: 2, max: 70, step: 0.1 },
  { key: "muscleMass", label: "Muscle mass", unit: "kg", group: "Body composition", hint: "Skeletal muscle mass from a body-composition scale.", min: 5, max: 150, step: 0.1 },
  { key: "neck", label: "Neck", unit: "cm", group: "Upper body", hint: "Just below the larynx, tape level.", min: 20, max: 70, step: 0.1 },
  { key: "shoulders", label: "Shoulders", unit: "cm", group: "Upper body", hint: "Around the widest point of the delts, arms relaxed.", min: 60, max: 180, step: 0.1 },
  { key: "chest", label: "Chest", unit: "cm", group: "Upper body", hint: "Across the nipples, at the end of a normal breath.", min: 50, max: 180, step: 0.1 },
  { key: "bicepLeft", label: "Biceps (left)", unit: "cm", group: "Upper body", hint: "Flexed, at the peak of the biceps.", min: 15, max: 70, step: 0.1 },
  { key: "bicepRight", label: "Biceps (right)", unit: "cm", group: "Upper body", hint: "Flexed, at the peak of the biceps.", min: 15, max: 70, step: 0.1 },
  { key: "forearmLeft", label: "Forearm (left)", unit: "cm", group: "Upper body", hint: "Widest part, fist clenched.", min: 15, max: 55, step: 0.1 },
  { key: "forearmRight", label: "Forearm (right)", unit: "cm", group: "Upper body", hint: "Widest part, fist clenched.", min: 15, max: 55, step: 0.1 },
  { key: "waist", label: "Waist", unit: "cm", group: "Core", hint: "At the navel, relaxed, after breathing out.", min: 40, max: 200, step: 0.1 },
  { key: "hips", label: "Hips", unit: "cm", group: "Core", hint: "Widest part of the glutes, feet together.", min: 50, max: 200, step: 0.1 },
  { key: "thighLeft", label: "Thigh (left)", unit: "cm", group: "Lower body", hint: "Just below the glute fold, standing.", min: 25, max: 110, step: 0.1 },
  { key: "thighRight", label: "Thigh (right)", unit: "cm", group: "Lower body", hint: "Just below the glute fold, standing.", min: 25, max: 110, step: 0.1 },
  { key: "calfLeft", label: "Calf (left)", unit: "cm", group: "Lower body", hint: "Widest part, standing with weight even.", min: 20, max: 70, step: 0.1 },
  { key: "calfRight", label: "Calf (right)", unit: "cm", group: "Lower body", hint: "Widest part, standing with weight even.", min: 20, max: 70, step: 0.1 },
  { key: "restingHeartRate", label: "Resting heart rate", unit: "bpm", group: "Health", hint: "Right after waking up, still lying down.", min: 25, max: 150, step: 1 },
];

export const MEASUREMENT_GROUPS: MeasurementGroup[] = ["Body composition", "Upper body", "Core", "Lower body", "Health"];

export const measurementType = (key: string) => MEASUREMENT_TYPES.find((t) => t.key === key);

export function bmiCategory(bmi: number) {
  if (bmi < 18.5) return { label: "Underweight", color: "#58c5cc" };
  if (bmi < 25) return { label: "Healthy", color: "#4ade80" };
  if (bmi < 30) return { label: "Overweight", color: "#ff9100" };
  return { label: "Obese", color: "#ff5050" };
}
