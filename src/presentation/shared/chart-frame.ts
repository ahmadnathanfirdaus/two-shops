import { Box, Canvas, Column, Element, Modifier, Row, key, mutableStateOf, onSizeChanged, remember, rememberId, widgetCss, type DrawScope, type MutableState } from "compose-typescript";
import { Colors, Shapes, Text, Typography, floating } from "compose-typescript/ui";

/** Round numbers from 0 up to a little above the largest value, at most five of them. */
export const scaleFor = (largest: number): number[] => {
  if (largest <= 0) return [0, 1];
  const rough = largest / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough)!;
  return Array.from({ length: Math.ceil(largest / step) + 1 }, (_, i) => i * step);
};

/** Where things are in the drawing, in px. */
export interface Plot {
  width: number;
  height: number;
  /** The middle of a step, counted from 0. */
  x: (index: number) => number;
  y: (value: number) => number;
  /** Room that belongs to one step. */
  stepWidth: number;
}
export interface ChartFrameProps {
  /** What it shows, for people who do not see it. */
  description: string;
  /** Each place from left to right, in words, such as "12 Dec: £612 from 14 orders". */
  steps: readonly string[];
  /** Below the drawing, by the place where they belong. */
  marks: readonly Mark[];
  largest: number;
  valueText: (value: number) => string;
  height?: number;
  /** State, so that several charts can point at the same place. */
  active?: MutableState<number | null>;
  /** What is shown next to the step that somebody points at. */
  details: (index: number) => void;
  draw: (scope: DrawScope, plot: Plot, active: number | null) => void;
}

const useChartCss = widgetCss("chart", ["@media print{[data-chart] canvas{print-color-adjust:exact;-webkit-print-color-adjust:exact}}"]);
const GAP = 8;

interface Mark {
  index: number;
  text: string;
}
/** All names, or every second or third one, counted from the last, until none touches the next. `width` is that of all steps, and `rem` the size of text. */
export const fittingMarks = (marks: readonly Mark[], count: number, width: number, rem: number): Mark[] => {
  const widthOf = ({ text }: Mark): number => (text.length * 0.48 + 0.6) * rem;
  const middleOf = ({ index }: Mark): number => ((index + 0.5) / count) * width;
  for (let every = 1; every < marks.length; every++) {
    const kept = marks.filter((_, i) => (marks.length - 1 - i) % every === 0);
    // The last one ends where the drawing does, so it needs all of its room on one side.
    if (kept.every((mark, i) => i === 0 || middleOf(mark) - middleOf(kept[i - 1]) >= widthOf(kept[i - 1]) / 2 + widthOf(mark) * (i === kept.length - 1 ? 1 : 0.5))) return kept;
  }
  return marks.slice(-1);
};

/**
 * A drawing over time with everything around it: lines with numbers at the side, names below, and what is behind each step for the
 * pointer, for fingers, and for the arrow keys. The numbers are text and not part of the drawing, so they follow the size of text.
 */
export const ChartFrame = ({ description, steps, marks, largest, valueText, height = 220, active: given, details, draw }: ChartFrameProps): void => {
  useChartCss();
  const own = remember(() => mutableStateOf<number | null>(null));
  const active = given ?? own;
  const id = rememberId("chart");
  const room = remember(() => mutableStateOf({ width: 0, rem: 16 }));
  const scale = scaleFor(largest);
  const top = scale[scale.length - 1];
  const count = steps.length;
  const pick = (index: number | null): void => { active.value = index === null ? null : Math.max(0, Math.min(count - 1, index)); };
  const pointAt = (e: PointerEvent): void => {
    const { left, width } = (e.currentTarget as HTMLElement).getBoundingClientRect();
    pick(Math.floor(((e.clientX - left) / width) * count));
  };
  const onKeyDown = (e: KeyboardEvent): void => {
    const now = active.value ?? count - 1;
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: count - 1, PageUp: now - 7, PageDown: now + 7 }[e.key];
    if (e.key === "Escape") pick(null);
    if (next === undefined) return;
    e.preventDefault();
    pick(next);
  };
  const shown = active.value;

  Element("div", {
    modifier: Modifier.fillMaxWidth().attr("data-chart", "").css({ display: "grid", "grid-template-columns": "auto minmax(0, 1fr)", "column-gap": `${GAP}px` }),
  }, () => {
    Box({ modifier: Modifier.height(height).semantics({ hidden: true }).css({ position: "relative", "min-width": "2.75rem" }) }, () => {
      for (const value of scale) {
        key(value, () => Text(valueText(value), {
          style: Typography.labelSmall, color: Colors.muted, fontWeight: 400,
          modifier: Modifier.position("absolute", { right: 0 }).style({ bottom: `${(value / top) * 100}%` }).css({ translate: "0 50%", "line-height": "1", "white-space": "nowrap" }),
        }));
      }
    });
    Element("div", {
      modifier: Modifier.height(height).fillMaxWidth().position("relative").borderRadius(Shapes.extraSmall).css({ "touch-action": "pan-y", cursor: "crosshair" }),
      attrs: {
        id, tabindex: 0, role: "slider", "aria-label": description, "aria-valuemin": 1, "aria-valuemax": count, "aria-valuenow": (shown ?? count - 1) + 1,
        "aria-valuetext": steps[shown ?? count - 1],
      },
      on: { pointermove: pointAt, pointerdown: pointAt, pointerleave: () => pick(null), keydown: onKeyDown, blur: () => pick(null) },
    }, () => {
      Canvas({ modifier: Modifier.fillMaxSize().css({ display: "block" }) }, (scope) => {
        const { width, height: full } = scope.size;
        const stepWidth = width / count;
        const plot: Plot = { width, height: full, stepWidth, x: (index) => (index + 0.5) * stepWidth, y: (value) => full - (value / top) * full };
        const grid = scope.color(Colors.outline);
        for (const value of scale) {
          const y = Math.max(0.5, Math.min(full - 0.5, Math.round(plot.y(value)) - 0.5));
          scope.drawLine(grid, { x: 0, y }, { x: width, y }, 1);
        }
        draw(scope, plot, active.value);
      });
      if (shown !== null) {
        const isRight = shown > count / 2;
        Column({
          modifier: floating().padding({ horizontal: 12, vertical: 8 }).zIndex(5).position("absolute", { top: 4 })
            .css({ "pointer-events": "none", "white-space": "nowrap", width: "max-content", "max-width": "min(260px, 70%)" })
            .style(isRight ? { right: `calc(${100 - ((shown + 0.5) / count) * 100}% + 12px)` } : { left: `calc(${((shown + 0.5) / count) * 100}% + 12px)` }),
        }, () => details(shown));
      }
    });
    Box({ modifier: Modifier.semantics({ hidden: true }).css({ "grid-column": "2", position: "relative", height: "1.75rem" })
      .then(onSizeChanged(({ width, height: line }) => { room.value = { width, rem: line / 1.75 }; })) }, () => {
      for (const { index, text } of fittingMarks(marks, count, room.value.width, room.value.rem)) {
        const place = (index + 0.5) / count;
        key(index, () => Text(text, {
          style: Typography.labelSmall, color: Colors.muted, fontWeight: 400,
          modifier: Modifier.position("absolute", { top: 8 }).style({ left: `${place * 100}%` }).css({ translate: place > 0.94 ? "calc(-100% + 8px)" : "-50%", "line-height": "1", "white-space": "nowrap" }),
        }));
      }
    });
  });
};

/** A sample of the color or line next to its name. */
export const LegendItem = (text: string, color: string, kind: "bar" | "line"): void => {
  Row({ verticalAlignment: "center", modifier: Modifier.css({ gap: "6px" }) }, () => {
    Box({ modifier: Modifier.width(kind === "bar" ? 10 : 16).height(kind === "bar" ? 10 : 2).background(color).borderRadius(kind === "bar" ? 2 : 0).css({ "forced-color-adjust": "none", "flex-shrink": "0" }) });
    Text(text, { style: Typography.bodySmall, color: Colors.muted });
  });
};
