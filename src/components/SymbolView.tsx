import React from "react";
import { SYMBOL_PATHS } from "./symbols.generated";

/*
 * SF Symbols look-alikes. Apple's SF Symbols license only covers apps for
 * Apple platforms, so the web uses Framework7 Icons (MIT, drawn after SF
 * Symbols, see scripts/build-symbols.mjs) plus a few drawn here in the same
 * style for symbols that set does not have. All use a 56×56 grid.
 */

const STROKE = 3.8; // matches the line weight of the Framework7 outlines

type Custom = (p: { stroke: number; maskId: string }) => React.ReactNode;

function star(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

const CUSTOM: Record<string, Custom> = {
  // Lifter pressing a barbell overhead
  "figure.strengthtraining.traditional": ({ stroke }) => (
    <>
      <rect x="4" y="3" width="6" height="14" rx="2.5" fill="currentColor" />
      <rect x="46" y="3" width="6" height="14" rx="2.5" fill="currentColor" />
      <path d="M8 10 H48" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" />
      <circle cx="28" cy="18.5" r="5" fill="currentColor" />
      <path
        d="M17 10 L20 24 Q21 27 24.5 27 H31.5 Q35 27 36 24 L39 10"
        fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      />
      <rect x="23" y="25" width="10" height="15" rx="4" fill="currentColor" />
      <path d="M25 38 L21 52 M31 38 L35 52" stroke="currentColor" strokeWidth={stroke + 1} strokeLinecap="round" />
    </>
  ),
  "chart.line.uptrend.xyaxis": ({ stroke }) => (
    <>
      <path d="M7 6 V49 H51" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M14 39 L24 27 L32 33 L47 15"
        fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      />
    </>
  ),
  "scalemass.fill": ({ stroke }) => (
    <>
      <circle cx="28" cy="12" r="5.5" fill="none" stroke="currentColor" strokeWidth={stroke} />
      <path d="M15 19 H41 Q45 19 46 23 L51.5 45 Q52.5 50 47.5 50 H8.5 Q3.5 50 4.5 45 L10 23 Q11 19 15 19 Z" fill="currentColor" />
    </>
  ),
  "medal.fill": () => (
    <>
      <path d="M13 3 H23 L31 21 H21 Z M43 3 H33 L25 21 H35 Z" fill="currentColor" />
      <path d={`M28 21 a15 15 0 1 1 0 30 a15 15 0 1 1 0 -30 Z ${star(28, 36, 8, 3.6)}`} fill="currentColor" fillRule="evenodd" />
    </>
  ),
  "birthday.cake.fill": () => (
    <>
      <path d="M16 4 q3 3.5 0 6 q-3 -2.5 0 -6 Z M28 4 q3 3.5 0 6 q-3 -2.5 0 -6 Z M40 4 q3 3.5 0 6 q-3 -2.5 0 -6 Z" fill="currentColor" />
      <rect x="14" y="12" width="4" height="12" rx="2" fill="currentColor" />
      <rect x="26" y="12" width="4" height="12" rx="2" fill="currentColor" />
      <rect x="38" y="12" width="4" height="12" rx="2" fill="currentColor" />
      <path d="M11 25 H45 Q50 25 50 30 V36 Q44 40 39 36 Q33.5 40 28 36 Q22.5 40 17 36 Q12 40 6 36 V30 Q6 25 11 25 Z" fill="currentColor" />
      <path d="M6 40.5 Q12 44 17 40.5 Q22.5 44 28 40.5 Q33.5 44 39 40.5 Q44 44 50 40.5 V47 Q50 52 45 52 H11 Q6 52 6 47 Z" fill="currentColor" />
    </>
  ),
  "rectangle.portrait.and.arrow.right": ({ stroke }) => (
    <>
      <path
        d="M31 16 V11 Q31 6 26 6 H13 Q8 6 8 11 V45 Q8 50 13 50 H26 Q31 50 31 45 V40"
        fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      />
      <path
        d="M21 28 H50 M42 20 L50 28 L42 36"
        fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      />
    </>
  ),
  "calendar.badge.clock": ({ stroke, maskId }) => (
    <>
      <mask id={maskId}>
        <rect width="56" height="56" fill="#fff" />
        <circle cx="42" cy="42" r="15" fill="#000" />
      </mask>
      <g mask={`url(#${maskId})`}>
        {SYMBOL_PATHS.calendar.map((d, i) => <path key={i} d={d} fill="currentColor" />)}
      </g>
      <circle cx="42" cy="42" r="11" fill="none" stroke="currentColor" strokeWidth={stroke} />
      <path d="M42 36 V42 L46 45" fill="none" stroke="currentColor" strokeWidth={stroke - 0.8} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  dumbbell: ({ stroke }) => (
    <>
      <rect x="2" y="21" width="6" height="14" rx="2.5" fill="currentColor" />
      <rect x="9" y="14" width="8" height="28" rx="3" fill="currentColor" />
      <rect x="39" y="14" width="8" height="28" rx="3" fill="currentColor" />
      <rect x="48" y="21" width="6" height="14" rx="2.5" fill="currentColor" />
      <path d="M17 28 H39" stroke="currentColor" strokeWidth={stroke + 0.6} strokeLinecap="round" />
    </>
  ),
};

export function SymbolView({
  name,
  tintColor = "#ffffff",
  size = 24,
  weight,
  className,
  style,
}: {
  name: string;
  tintColor?: string;
  size?: number;
  weight?: "bold" | "regular";
  className?: string;
  style?: React.CSSProperties;
}) {
  const maskId = React.useId();
  const bold = weight === "bold";
  const custom = Object.hasOwn(CUSTOM, name) ? CUSTOM[name] : undefined;
  const paths = custom ? null : (SYMBOL_PATHS[name] ?? SYMBOL_PATHS.info);

  return (
    <svg
      viewBox="0 0 56 56"
      width={size}
      height={size}
      color={tintColor}
      className={className}
      style={{ flexShrink: 0, overflow: "visible", ...style }}
      aria-hidden
    >
      {custom
        ? custom({ stroke: bold ? STROKE + 1.2 : STROKE, maskId: `sym${maskId.replace(/:/g, "")}` })
        : paths!.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="currentColor"
              // "bold": thicken the filled outline the way SF's heavier weights do
              stroke={bold ? "currentColor" : undefined}
              strokeWidth={bold ? 1.4 : undefined}
              strokeLinejoin="round"
            />
          ))}
    </svg>
  );
}
