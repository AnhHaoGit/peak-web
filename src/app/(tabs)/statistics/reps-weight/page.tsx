import StatisticsDetail from "@/components/StatisticsDetail";

export default function Page() {
  return <StatisticsDetail endpoint="reps-weight" title="Reps & Weight (kgs)" subtitle="Estimated 1RM per set over time" unit="kgs" errorLabel="reps-weight" />;
}
