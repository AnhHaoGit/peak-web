import {
  Bell, Cake, Calendar, CalendarClock, ChartColumn, ChartLine, Check, ChevronDown,
  ChevronLeft, ChevronRight, ChevronUp, CircleCheck, CircleUserRound, Clock, Dumbbell,
  Flame, Hash, House, Info, LogOut, Medal, Menu, Pencil, Plus, Scale, Timer, Trash,
  Trash2, Type, WifiOff, X, type LucideIcon,
} from "lucide-react";

/** SF Symbol name (as used in the iOS app) → closest Lucide icon */
const MAP: Record<string, LucideIcon> = {
  "house.fill": House,
  calendar: Calendar,
  "figure.strengthtraining.traditional": Dumbbell,
  "chart.line.uptrend.xyaxis": ChartLine,
  "person.crop.circle": CircleUserRound,
  checkmark: Check,
  xmark: X,
  multiply: X,
  info: Info,
  plus: Plus,
  "flame.fill": Flame,
  "line.3.horizontal": Menu,
  stopwatch: Timer,
  "checkmark.circle": CircleCheck,
  "checkmark.circle.fill": CircleCheck,
  trash: Trash,
  "trash.fill": Trash2,
  "chevron.up": ChevronUp,
  "chevron.down": ChevronDown,
  "chevron.left": ChevronLeft,
  "chevron.right": ChevronRight,
  dumbbell: Dumbbell,
  "chart.bar.fill": ChartColumn,
  "clock.fill": Clock,
  "scalemass.fill": Scale,
  number: Hash,
  "medal.fill": Medal,
  "calendar.badge.clock": CalendarClock,
  textformat: Type,
  "birthday.cake.fill": Cake,
  "bell.fill": Bell,
  "rectangle.portrait.and.arrow.right": LogOut,
  pencil: Pencil,
  "wifi.slash": WifiOff,
};

// Icons whose SF ".fill" look is a solid shape
const SOLID = new Set(["house.fill", "flame.fill", "medal.fill", "bell.fill", "birthday.cake.fill"]);

export function SymbolView({
  name,
  tintColor = "#ffffff",
  size = 24,
  weight,
  className,
}: {
  name: string;
  tintColor?: string;
  size?: number;
  weight?: "bold" | "regular";
  className?: string;
}) {
  const Icon = MAP[name] ?? Info;
  return (
    <Icon
      color={tintColor}
      fill={SOLID.has(name) ? tintColor : "none"}
      size={size}
      strokeWidth={weight === "bold" ? 2.6 : 2}
      className={className}
      aria-hidden
    />
  );
}
