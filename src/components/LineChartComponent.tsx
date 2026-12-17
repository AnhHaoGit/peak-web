"use client";

import React from "react";
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import type { StatisticsDataPoint } from "@/lib/types";

const COLORS = {
  background: "#000000",
  card: "#181818",
  border: "#717171",
  textSecondary: "#717171",
  accent: "#ff9100",
};
const CHART_HEIGHT = 220;
const SPACING = 64;

/** Single-series area chart; tap a point to show the value card below (like the iOS app). */
const LineChartComponent = ({
  data,
  unit,
  fitDomain = false,
}: {
  data: StatisticsDataPoint[];
  unit: string;
  /** zoom the Y axis to the data (for small changes like body weight) instead of starting at 0 */
  fitDomain?: boolean;
}) => {
  const [focused, setFocused] = React.useState<StatisticsDataPoint | null>(null);
  const width = Math.max(300, 32 + 48 + data.length * SPACING);

  return (
    <div>
      <div className="no-scrollbar overflow-x-auto">
        <AreaChart
          width={width}
          height={CHART_HEIGHT + 30}
          data={data}
          margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
          onClick={(state) => {
            const i = Number(state?.activeTooltipIndex);
            if (!Number.isNaN(i) && data[i]) setFocused(data[i]);
          }}
        >
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.accent} stopOpacity={0.35} />
              <stop offset="100%" stopColor={COLORS.background} stopOpacity={0.35} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="transparent" />
          <XAxis dataKey="label" stroke={COLORS.border} tick={{ fill: COLORS.textSecondary, fontSize: 10 }} />
          <YAxis
            width={48}
            stroke={COLORS.border}
            tick={{ fill: COLORS.textSecondary, fontSize: 10 }}
            tickCount={5}
            domain={
              fitDomain
                ? [
                    (min: number) => Math.floor(min - Math.max(1, Math.abs(min) * 0.03)),
                    (max: number) => Math.ceil(max + Math.max(1, Math.abs(max) * 0.03)),
                  ]
                : undefined
            }
            allowDecimals={false}
          />
          <Tooltip content={() => null} cursor={{ stroke: COLORS.border, strokeOpacity: 0.6 }} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={COLORS.accent}
            strokeWidth={3}
            fill="url(#fill)"
            baseValue={fitDomain ? "dataMin" : undefined}
            dot={{ r: 4, fill: COLORS.accent, stroke: COLORS.accent }}
            activeDot={{ r: 6, fill: COLORS.accent, stroke: COLORS.accent }}
            isAnimationActive={false}
          />
        </AreaChart>
      </div>

      <div
        className="mx-auto mt-5 flex w-fit flex-col items-center gap-1 rounded-xl border px-2.5 py-1.5"
        style={{ backgroundColor: COLORS.card, borderColor: COLORS.border, opacity: focused ? 1 : 0 }}
      >
        <span style={{ color: COLORS.textSecondary, fontSize: 11 }}>{focused?.label ?? " "}</span>
        <span className="font-sans-bold text-text-primary">{focused ? `${focused.value} ${unit}` : ""}</span>
      </div>
    </div>
  );
};

export default LineChartComponent;
