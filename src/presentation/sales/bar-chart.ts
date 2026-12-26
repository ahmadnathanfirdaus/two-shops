import { Modifier } from "compose-typescript";
import type { ChartState } from "compose-typescript/charts";
import { Colors } from "compose-typescript/ui";
import { ComboChart } from "compose-typescript/ui/charts";
import type { SalesStep, StepSize } from "../../domain/sales.ts";
import { dayOfMonth, dayShort, monthOf, period } from "../shared/format.ts";

export const stepName = (step: SalesStep, size: StepSize): string => (size === "day" ? dayShort(step.start) : size === "month" ? monthOf(step.start) : period(step));
/** Short, for below a chart. */
const markName = (step: SalesStep, size: StepSize): string => (size === "month" ? monthOf(step.start).slice(0, 3) : dayOfMonth(step.start));

/** The series of a year earlier, by the name that it has in a ChartState. */
const BEFORE = "before";

export interface BarChartProps {
  description: string;
  steps: readonly SalesStep[];
  size: StepSize;
  /** The same steps a year earlier, or nothing. */
  before?: readonly number[];
  valueText: (value: number) => string;
  sideText: (value: number) => string;
  /** Gives several charts the same scale. */
  largest?: number;
  height?: number;
  /** Several charts with the same one point at the same place. */
  state?: ChartState;
  /** false where the same numbers are in a table next to it. */
  hasOwnTable?: boolean;
}
/** A bar for each step, and a line at the height that it had a year earlier, so both can be read at the same place. */
export const BarChart = ({ description, steps, size, before = [], valueText, sideText, largest, height, state, hasOwnTable = true }: BarChartProps): void => {
  const byStart = new Map(steps.map((step) => [step.start as string, step]));
  type Line = SalesStep & { before?: number };
  ComboChart<Line>({
    contentDescription: description, height, state, data: steps.map((step, i): Line => ({ ...step, before: before[i] })), x: (step) => step.start,
    series: [
      { id: "now", name: { day: "Each day", week: "Each week", month: "Each month" }[size], value: (step) => step.amount, kind: "bar" },
      ...(before.length ? [{ id: BEFORE, name: "A year earlier", value: (step: Line) => step.before, kind: "line" as const, curve: "step" as const }] : []),
    ],
    // The bars have the color of the shop. What was a year earlier is only there to compare with, so it is quieter.
    seriesColor: ({ id }) => (id === BEFORE ? Colors.muted : undefined), parts: { line: Modifier.css({ "stroke-width": "1.5" }) },
    xAxis: { scale: "band", format: (start: string, place: "axis" | "value") => (place === "axis" ? markName : stepName)(byStart.get(start)!, size) },
    yAxis: { min: 0, max: largest, tickCount: height && height < 150 ? 3 : 4, format: (value, place) => (place === "axis" ? sideText : valueText)(value) },
    // Whoever points at a day wants to compare it with the same day a year earlier, so both stay as they are.
    highlight: "category", table: hasOwnTable ? "hidden" : "none",
  });
};
