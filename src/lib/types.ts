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
