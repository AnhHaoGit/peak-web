"use client";

import React from "react";
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import type { StatisticsDataPoint } from "@/lib/types";

const COLORS = { card: "#181818", border: "#717171", textPrimary: "#ffffff", textSecondary: "#717171" };
const LINE_COLORS = ["#ff9100", "#58c5cc", "#ff5050", "#81c784", "#e57373", "#7c5cff", "#4caf50", "#ffc107"];
const CHART_HEIGHT = 220;

/** One line per set (estimated 1RM), legend + focused card, like the iOS app. */
const MultiLineChartComponent = ({ data, unit }: { data: StatisticsDataPoint[][]; unit: string }) => {
  const [focusedIndex, setFocusedIndex] = React.useState<number | null>(null);

  const rows = React.useMemo(
    () =>
      (data[0] ?? []).map((point, i) => {
        const row: Record<string, string | number> = { label: point.label };
        data.forEach((line, s) => {
          if (line[i]) row[`s${s}`] = line[i].value;
        });
        return row;
      }),
    [data],
  );
  const width = Math.max(300, 32 + 48 + rows.length * 64);
  const focusedLabel = focusedIndex !== null ? data[0]?.[focusedIndex]?.label : null;

  return (
    <div>
      <div className="no-scrollbar overflow-x-auto">
        <LineChart
          width={width}
          height={CHART_HEIGHT + 30}
          data={rows}
          margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
          onClick={(state) => {
            const i = Number(state?.activeTooltipIndex);
            if (!Number.isNaN(i)) setFocusedIndex(i);
          }}
        >
          <CartesianGrid stroke={COLORS.border} vertical={false} />
          <XAxis dataKey="label" stroke={COLORS.border} tick={{ fill: COLORS.textSecondary, fontSize: 11 }} />
          <YAxis width={48} stroke={COLORS.border} tick={{ fill: COLORS.textSecondary, fontSize: 10 }} tickCount={5} />
          <Tooltip content={() => null} cursor={{ stroke: COLORS.border, strokeOpacity: 0.6 }} />
          {data.map((_, s) => (
            <Line
              key={s}
              type="monotone"
              dataKey={`s${s}`}
              stroke={LINE_COLORS[s % LINE_COLORS.length]}
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </div>

      <div className="mt-3 flex flex-row flex-wrap justify-center gap-3">
        {data.map((_, s) => (
          <div key={s} className="flex flex-row items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: LINE_COLORS[s % LINE_COLORS.length] }} />
            <span style={{ color: COLORS.textSecondary, fontSize: 12 }}>Set {s + 1}</span>
          </div>
        ))}
      </div>

      <div
        className="mx-auto mt-5 flex w-fit min-w-[140px] flex-col items-center gap-1.5 rounded-xl border px-3.5 py-2.5"
        style={{ backgroundColor: COLORS.card, borderColor: COLORS.border, opacity: focusedIndex !== null ? 1 : 0 }}
      >
        <span style={{ color: COLORS.textSecondary, fontSize: 11 }}>{focusedLabel ?? " "}</span>
        {focusedIndex !== null &&
          data.map((line, s) => {
            const point = line[focusedIndex];
            return (
              <div key={s} className="flex w-full flex-row items-center justify-between gap-1.5">
                <div className="flex flex-row items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ backgroundColor: LINE_COLORS[s % LINE_COLORS.length] }} />
                  <span style={{ color: COLORS.textSecondary, fontSize: 11 }}>Set {s + 1}</span>
                </div>
                <span style={{ color: COLORS.textPrimary, fontSize: 13, fontWeight: 700 }}>
                  {point ? `${point.value} ${unit}` : "—"}
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
};

export default MultiLineChartComponent;
