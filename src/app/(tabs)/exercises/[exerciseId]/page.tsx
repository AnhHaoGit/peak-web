import { StackHeader } from "@/components/StackHeader";
import data from "@/data/exercises-full.json";
import type { ExerciseFull } from "@/lib/types";

const EXERCISES = data as ExerciseFull[];

// Server component: the full exercise data (instructions, gifs) never ships to the browser.
export function generateStaticParams() {
  return EXERCISES.map((e) => ({ exerciseId: String(e.id) }));
}

export default async function ExerciseDetailScreen({ params }: PageProps<"/exercises/[exerciseId]">) {
  const { exerciseId } = await params;
  const exercise = EXERCISES.find((item) => String(item.id) === exerciseId);

  if (!exercise) {
    return (
      <>
        <StackHeader fallback="/exercises" />
        <div className="flex min-h-[60dvh] items-center justify-center px-4">
          <h1 className="font-sans-bold text-2xl text-text-primary">Exercise not found</h1>
        </div>
      </>
    );
  }

  return (
    <>
      <StackHeader fallback="/exercises" />
      <div className="pb-tabbar px-4 py-4">
        <div className="rounded-3xl border border-primary bg-background/90 p-4">
          <div className="mb-4 overflow-hidden rounded-2xl border border-primary bg-background">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={exercise.gif} alt={exercise.name} className="h-56 w-full object-cover" />
          </div>

          <h1 className="font-sans-bold text-3xl text-text-primary">{exercise.name}</h1>
          <p className="mt-2 font-sans-medium text-base text-text-secondary">
            {exercise.type} • {exercise.difficulty}
          </p>

          <div className="mt-4 flex flex-row flex-wrap">
            <span className="mr-2 mb-2 rounded-full border border-accent-2 px-3 py-2 font-sans-semibold text-sm text-accent-2">
              Target: {exercise.targetMuscle}
            </span>
            <span className="mr-2 mb-2 rounded-full border border-primary px-3 py-2 font-sans-semibold text-sm text-text-primary">
              Log: {exercise.logType}
            </span>
          </div>

          <section className="mt-4">
            <h2 className="mb-2 font-sans-semibold text-lg text-text-primary">Secondary muscles</h2>
            <p className="font-sans-regular text-base text-text-secondary">{exercise.secondaryMuscles.join(", ") || "None"}</p>
          </section>

          <section className="mt-4">
            <h2 className="mb-2 font-sans-semibold text-lg text-text-primary">Equipment</h2>
            <p className="font-sans-regular text-base text-text-secondary">{exercise.equipment.join(", ") || "None"}</p>
          </section>

          <section className="mt-4">
            <h2 className="mb-2 font-sans-semibold text-lg text-text-primary">Instructions</h2>
            {exercise.instruction.map((step, index) => (
              <p key={index} className="mb-2 font-sans-regular text-base text-text-secondary">
                {step}
              </p>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
