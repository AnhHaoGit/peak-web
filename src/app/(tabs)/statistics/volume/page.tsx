import StatisticsDetail from "@/components/StatisticsDetail";

export default function Page() {
  return <StatisticsDetail endpoint="volume" title="Volume (kgs)" subtitle="Total weight lifted over time" unit="kgs" errorLabel="volume" />;
}
