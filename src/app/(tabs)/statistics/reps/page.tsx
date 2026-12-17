import StatisticsDetail from "@/components/StatisticsDetail";

export default function Page() {
  return <StatisticsDetail endpoint="reps" title="Reps" subtitle="Total reps completed over time" unit="reps" errorLabel="reps" />;
}
