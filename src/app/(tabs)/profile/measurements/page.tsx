import { StackHeader } from "@/components/StackHeader";
import { SymbolView } from "@/components/SymbolView";

export default function Page() {
  return (
    <>
      <StackHeader fallback="/profile" />
      <div className="flex flex-col items-center">
        <SymbolView name="scalemass.fill" weight="bold" size={80} />
        <h1 className="text-center font-sans-heavy text-4xl text-text-primary">Measurements</h1>
      </div>
    </>
  );
}
