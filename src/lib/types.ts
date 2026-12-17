export type WorkoutSet = {
  id: number;
  reps: number | null;
  weight: number | null;
};

export type WorkoutExercise = {
  id: number;
  name: string;
  targetMuscle: string;
  secondaryMuscles: string[];
  equipment: string[];
  type: string;
  img?: string;
  sets: WorkoutSet[];
  note?: string;
  technique?: string;
};

export type SessionStatus = "Not started yet" | "In progress" | "Completed";

export type WorkoutSession = {
  _id: string;
  name: string;
  date: string;
  time: string;
  exercises: WorkoutExercise[];
  createdAt: string;
  status: SessionStatus;
  startedAt?: string;
  finishedAt?: string;
};

export type UserData = {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
  routine?: "daily" | "weekly";
  /** "YYYY-MM-DD" */
  birthday?: string;
  /** Small JPEG data URL chosen on the web; falls back to the Google picture */
  customPicture?: string | null;
  /** IANA zone the user lives in, kept fresh by the web app */
  timezone?: string;
  weeklyPlan?: WeeklyPlanItem[];
  notificationSettings?: NotificationSettings;
};

/** A workout that repeats on the chosen weekdays (0 = Monday … 6 = Sunday). */
export type WeeklyPlanItem = {
  id: string;
  name: string;
  days: number[];
  /** "HH:mm", local time */
  time: string;
  exercises: WorkoutExercise[];
};

export type NotificationSettings = {
  /** Remind before each workout that hasn't started */
  workoutReminders: boolean;
  /** Minutes before the start time (0 = at start) */
  reminderLeadMinutes: number;
  /** Morning overview of today's workouts */
  dailySummary: boolean;
  /** "HH:mm", local time */
  dailySummaryTime: string;
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  workoutReminders: true,
  reminderLeadMinutes: 30,
  dailySummary: true,
  dailySummaryTime: "07:00",
};

export type AchievementKind = "weight" | "reps" | "hold" | "time" | "distance" | "custom";

export type Achievement = {
  _id: string;
  kind: AchievementKind;
  title: string;
  exerciseId?: number | null;
  /** kg | reps | seconds | seconds | km | custom number */
  value: number;
  /** reps done at that weight ("weight" kind) */
  reps?: number | null;
  /** label for "custom" kind */
  unit?: string;
  date: string;
  note?: string;
  createdAt: string;
};

export type Measurement = {
  _id: string;
  type: string;
  value: number;
  date: string;
  createdAt: string;
};

export type StatisticsDataPoint = {
  label: string;
  value: number;
};

export type ExerciseLite = {
  id: number;
  name: string;
  type: string;
  targetMuscle: string;
  secondaryMuscles: string[];
  equipment: string[];
  img: string;
};

export type ExerciseFull = ExerciseLite & {
  difficulty: string;
  logType: string;
  instruction: string[];
  gif: string;
};
