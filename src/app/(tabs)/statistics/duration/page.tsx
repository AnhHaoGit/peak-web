import StatisticsDetail from "@/components/StatisticsDetail";

export default function Page() {
  return <StatisticsDetail endpoint="duration" title="Duration (mins)" subtitle="How long your sessions last" unit="mins" errorLabel="duration" />;
}
