import { Column, Row, Modifier, type DrawScope } from "compose-typescript";
import { Card, Colors, Text, Typography } from "compose-typescript/ui";
import { dayOf, timeOf, type DateTime } from "../../domain/calendar.ts";
import type { TodaySales } from "../../domain/sales.ts";
import { ChartFrame, LegendItem, type Plot } from "../shared/chart-frame.ts";
import { count, shortMoney, time, weekdayLong, wholeMoney } from "../shared/format.ts";

/** The hours that say something. At night only the website sells. */
const FIRST_HOUR = 6;
const hourText = (hour: number): string => `${String(hour).padStart(2, "0")}:00`;

const lineThrough = (values: readonly number[], plot: Plot): Path2D => {
  const path = new Path2D();
  values.forEach((value, i) => (i ? path.lineTo(plot.x(i), plot.y(value)) : path.moveTo(plot.x(i), plot.y(value))));
  return path;
};
const drawLines = (scope: DrawScope, plot: Plot, own: readonly number[], usual: readonly number[], active: number | null): void => {
  const muted = scope.color(Colors.controlOutline);
  const accent = scope.color(Colors.primaryText);
  if (active !== null) scope.drawLine(scope.color(Colors.controlOutline), { x: plot.x(active), y: 0 }, { x: plot.x(active), y: plot.height }, 1);
  scope.drawPath(lineThrough(usual, plot), muted, 2);
  if (!own.length) return;
  scope.drawPath(lineThrough(own, plot), accent, 3);
  const last = own.length - 1;
  const at = active !== null && active <= last ? active : last;
  scope.drawCircle(scope.color(Colors.surface), { center: { x: plot.x(at), y: plot.y(own[at]) }, radius: 7 });
  scope.drawCircle(accent, { center: { x: plot.x(at), y: plot.y(own[at]) }, radius: 5 });
};

/** In words first: most people only want to know whether today is a good day. */
const sentenceOf = ({ amount, usualByNow }: TodaySales, now: DateTime): string => {
  const difference = amount - usualByNow;
  const usual = `a usual ${weekdayLong(dayOf(now))} by ${time(timeOf(now))}`;
  if (Math.abs(difference) < Math.max(1000, usualByNow * 0.05)) return `About as much as ${usual}.`;
  return `${wholeMoney(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than ${usual}.`;
};

export const SalesTodayCard = ({ sales, now }: { sales: TodaySales; now: DateTime }): void => {
  const own = sales.soFar.slice(FIRST_HOUR);
  const usual = sales.usual.slice(FIRST_HOUR);
  const steps = usual.map((value, i) => `Until ${hourText(FIRST_HOUR + i + 1)}: ${i < own.length ? `${wholeMoney(own[i])} today, ` : ""}usually ${wholeMoney(value)}`);
  Card({ horizontalAlignment: "stretch" }, () => {
    Column({ modifier: Modifier.margin({ bottom: 16 }) }, () => {
      Text(`${wholeMoney(sales.amount)} from ${count(sales.orders, "order")}`, { as: "p", style: Typography.title });
      Text(sentenceOf(sales, now), { as: "p", color: Colors.muted });
    });
    ChartFrame({
      description: "Sales of today by hour, next to a usual day", steps, height: 190, largest: Math.max(...own, ...usual), valueText: shortMoney,
      marks: [6, 9, 12, 15, 18, 21].map((hour) => ({ index: hour - FIRST_HOUR, text: hourText(hour) })),
      draw: (scope, plot, active) => drawLines(scope, plot, own, usual, active),
      details: (i) => {
        Text(`Until ${hourText(FIRST_HOUR + i + 1)}`, { style: Typography.labelSmall });
        if (i < own.length) Text(`Today ${wholeMoney(own[i])}`, { style: Typography.bodySmall });
        Text(`Usually ${wholeMoney(usual[i])}`, { style: Typography.bodySmall });
      },
    });
    Row({ wrap: true, modifier: Modifier.css({ gap: "4px 16px" }).padding({ top: 8 }) }, () => {
      LegendItem("Today", Colors.primaryText, "line");
      LegendItem(`A usual ${weekdayLong(dayOf(now))}, from the last eight`, Colors.controlOutline, "line");
    });
  });
};
