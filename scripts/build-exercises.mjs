// Generates exercise data for the web app from the Expo app's source of truth
// (../peak/src/constants/exercises.ts). Run: npm run exercises
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, "../../peak/src/constants/exercises.ts");
const { EXERCISES } = await import(source);

const full = EXERCISES;
// Lightweight list shipped to the browser (no instructions / gifs).
const lite = EXERCISES.map(
  ({ id, name, type, targetMuscle, secondaryMuscles, equipment, img }) => ({
    id,
    name,
    type,
    targetMuscle,
    secondaryMuscles,
    equipment,
    img,
  }),
);

writeFileSync(resolve(here, "../src/data/exercises-full.json"), JSON.stringify(full));
writeFileSync(resolve(here, "../src/data/exercises-lite.json"), JSON.stringify(lite));
console.log(`Wrote ${full.length} exercises`);
