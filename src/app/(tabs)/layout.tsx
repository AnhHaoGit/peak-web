import { TabBar } from "@/components/TabBar";
import { RouteTransition } from "@/components/RouteTransition";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-background">
      <RouteTransition>{children}</RouteTransition>
      <TabBar />
    </div>
  );
}
