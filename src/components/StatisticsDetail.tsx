"use client";

import React from "react";
import ExercisesPickerModal from "./ExercisesPickerModal";
import LineChartComponent from "./LineChartComponent";
import MultiLineChartComponent from "./MultiLineChartComponent";
import { StackHeader } from "./StackHeader";
import { Spinner } from "./Spinner";
import { BASE_URL, suggestedNames } from "@/lib/constants";
import showToast from "@/lib/toast";
import type { StatisticsDataPoint } from "@/lib/types";
import { useAuth } from "@/context/auth";

type Props = {
  endpoint: "volume" | "duration" | "reps" | "reps-weight";
  title: string;
  subtitle: string;
  unit: string;
  errorLabel: string;
};

/**
 * Shared body of the four statistics screens in the iOS app:
 *  - volume / duration: pick a session name, single line chart
 *  - reps: pick an exercise, single line chart
 *  - reps-weight: pick an exercise, one line per set
 */
export default function StatisticsDetail({ endpoint, title, subtitle, unit, errorLabel }: Props) {
  const byName = endpoint === "volume" || endpoint === "duration";
  const multi = endpoint === "reps-weight";
  const { user, fetchWithAuth } = useAuth();
  const [selectedName, setSelectedName] = React.useState("Pull Day");
  const [selectedExercise, setSelectedExercise] = React.useState<{ id: number; name: string } | null>(null);
  const [isModalVisible, setModalVisible] = React.useState(false);
  const [data, setData] = React.useState<StatisticsDataPoint[] | StatisticsDataPoint[][]>([]);
  const [isFetching, setIsFetching] = React.useState(false);
  const cache = React.useRef(new Map<string, typeof data>());

  const query = byName
    ? `name=${encodeURIComponent(selectedName)}`
    : selectedExercise
      ? `exerciseId=${selectedExercise.id}`
      : null;

  React.useEffect(() => {
    if (!user || !query) return;
    let cancelled = false;
    const cached = cache.current.get(query);
    if (cached) setData(cached);
    else setIsFetching(true);

    (async () => {
      try {
        const response = await fetchWithAuth(`${BASE_URL}/api/statistics/${endpoint}?${query}`, { method: "GET" });
        if (!response.ok) throw new Error();
        const json = await response.json();
        cache.current.set(query, json);
        if (!cancelled) setData(json);
      } catch {
        if (!cancelled && !cached) {
          showToast("errorToast", `Cannot load ${errorLabel} statistics. Check your internet connection.`);
        }
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchWithAuth, user, query, endpoint, errorLabel]);

  const hasData = multi
    ? (data as StatisticsDataPoint[][]).some((line) => line.length > 0)
    : data.length > 0;

  return (
    <>
      <StackHeader fallback="/statistics" />
      <div className="pb-tabbar px-4 py-4">
        {byName ? (
          <>
            <h1 className="font-sans-bold text-3xl text-text-primary">{title}</h1>
            <p className="mb-3 font-sans-regular text-sm text-text-secondary">{subtitle}</p>
            <div className="no-scrollbar mb-12 flex overflow-x-auto">
              {suggestedNames.map((name) => {
                const selected = name === selectedName;
                const disabled = isFetching && !selected;
                return (
                  <button
                    type="button"
                    key={name}
                    disabled={disabled}
                    onClick={() => setSelectedName(name)}
                    className={`mr-2 shrink-0 rounded-full border-2 px-3 py-2 ${
                      selected ? "border-accent-2 bg-accent-2" : "border-primary bg-background"
                    } ${disabled ? "opacity-40" : ""}`}
                  >
                    <span className={`font-sans-medium text-sm ${selected ? "text-background" : "text-text-primary"}`}>{name}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mb-6 flex flex-row items-center justify-between gap-2">
            <div>
              <h1 className={`font-sans-bold text-text-primary ${multi ? "text-2xl" : "text-3xl"}`}>{title}</h1>
              <p className="mb-3 font-sans-regular text-sm text-text-secondary">{subtitle}</p>
            </div>
            <button type="button" onClick={() => setModalVisible(true)} className="shrink-0 rounded-full bg-white px-4 py-2">
              <span className="font-sans-semibold text-lg text-black">Select exercise</span>
            </button>
          </div>
        )}

        {!byName && !selectedExercise && (
          <div className="flex items-center justify-center pt-20">
            <p className="font-sans-regular text-lg text-text-secondary">Select one exercise to continue</p>
          </div>
        )}

        {query && isFetching && (
          <div className="flex flex-col items-center justify-center pt-20">
            <Spinner />
            {selectedExercise && !byName && (
              <p className="mt-3 font-sans-regular text-sm text-text-secondary">
                Fetching {multi ? "reps & weight" : "reps"} for {selectedExercise.name}...
              </p>
            )}
          </div>
        )}

        {query && !isFetching && !hasData && (
          <div className="flex items-center justify-center pt-20">
            <p className="font-sans-regular text-2xl text-text-secondary">No data found</p>
          </div>
        )}

        {query && !isFetching && hasData && (
          <>
            {selectedExercise && !byName && (
              <p className="mb-3 font-sans-regular text-sm text-text-secondary">Showing data for {selectedExercise.name}</p>
            )}
            {multi ? (
              <MultiLineChartComponent data={data as StatisticsDataPoint[][]} unit={unit} />
            ) : (
              <LineChartComponent data={data as StatisticsDataPoint[]} unit={unit} />
            )}
          </>
        )}

        {!byName && (
          <ExercisesPickerModal
            mode="single"
            visible={isModalVisible}
            onClose={() => setModalVisible(false)}
            onSelectExercise={(chosen) => {
              setSelectedExercise(chosen);
              setModalVisible(false);
            }}
          />
        )}
      </div>
    </>
  );
}
