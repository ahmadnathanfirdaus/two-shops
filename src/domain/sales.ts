import { addDays, dayOf, daysIn, hourOf, timeOf, type DateTime, type Day, type Period } from "./calendar.ts";
import { goodsTotal, type Order } from "./order.ts";

/** What was sold, without the fees for deliveries. A cancelled order was not. */
const isSale = (order: Order): boolean => order.status !== "cancelled";

export interface DaySales {
  day: Day;
  /** In pence. */
  amount: number;
  orders: number;
}
export type SalesByDay = ReadonlyMap<Day, DaySales>;

export const salesByDay = (orders: readonly Order[]): SalesByDay => {
  const days = new Map<Day, DaySales>();
  for (const order of orders) {
    if (!isSale(order)) continue;
    const day = dayOf(order.placedAt);
    const so = days.get(day) ?? { day, amount: 0, orders: 0 };
    days.set(day, { day, amount: so.amount + goodsTotal(order), orders: so.orders + 1 });
  }
  return days;
};

/** One bar of a chart: a day, a week, or a month. */
export interface SalesStep extends Period {
  amount: number;
  orders: number;
}
export type StepSize = "day" | "week" | "month";
/** About thirty to sixty steps can be told apart on a phone and still say something on a wide screen. */
export const stepSizeFor = (period: Period): StepSize => {
  const days = daysIn(period).length;
  return days <= 45 ? "day" : days <= 200 ? "week" : "month";
};

const startsStep = (day: Day, size: StepSize, index: number): boolean => size === "day" || index === 0 || (size === "week" ? index % 7 === 0 : day.endsWith("-01"));
export const salesInSteps = (sales: SalesByDay, period: Period, size: StepSize): SalesStep[] => {
  const steps: SalesStep[] = [];
  daysIn(period).forEach((day, index) => {
    if (startsStep(day, size, index)) steps.push({ start: day, end: day, amount: 0, orders: 0 });
    const step = steps[steps.length - 1];
    const sold = sales.get(day);
    step.end = day;
    step.amount += sold?.amount ?? 0;
    step.orders += sold?.orders ?? 0;
  });
  return steps;
};
export const totalOf = (sales: SalesByDay, period: Period): { amount: number; orders: number } =>
  daysIn(period).reduce((sum, day) => ({ amount: sum.amount + (sales.get(day)?.amount ?? 0), orders: sum.orders + (sales.get(day)?.orders ?? 0) }), { amount: 0, orders: 0 });

/** 0.12 for 12% more, or null when there is nothing to compare with. */
export const changeFrom = (now: number, before: number): number | null => (before > 0 ? now / before - 1 : null);

export interface TodaySales {
  /** The sum at the end of each hour from 0 to the hour of now. The last one is the sum until now. */
  soFar: readonly number[];
  /** The same for all 24 hours of a usual day: the mean of the last eight days with this weekday. */
  usual: readonly number[];
  amount: number;
  orders: number;
  /** What there usually is at this time of the day. */
  usualByNow: number;
}
const USUAL_WEEKS = 8;
export const salesOfToday = (orders: readonly Order[], now: DateTime): TodaySales => {
  const today = dayOf(now);
  const before = new Set(Array.from({ length: USUAL_WEEKS }, (_, i) => addDays(today, -7 * (i + 1))));
  const own = Array<number>(24).fill(0);
  const others = Array<number>(24).fill(0);
  let count = 0;
  let usualByNow = 0;
  for (const order of orders) {
    if (!isSale(order)) continue;
    const day = dayOf(order.placedAt);
    const amount = goodsTotal(order);
    if (day === today) {
      own[hourOf(order.placedAt)] += amount;
      count++;
    } else if (before.has(day)) {
      others[hourOf(order.placedAt)] += amount / USUAL_WEEKS;
      if (timeOf(order.placedAt) <= timeOf(now)) usualByNow += amount / USUAL_WEEKS;
    }
  }
  const running = (hours: readonly number[]): number[] => hours.map((_, i) => hours.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const soFar = running(own).slice(0, hourOf(now) + 1);
  return { soFar, usual: running(others), amount: soFar.at(-1) ?? 0, orders: count, usualByNow };
};

export interface ProductSales {
  productId: string;
  name: string;
  quantity: number;
  amount: number;
}
/** The best ones first. */
export const salesByProduct = (orders: readonly Order[], period: Period): ProductSales[] => {
  const products = new Map<string, ProductSales>();
  for (const order of orders) {
    const day = dayOf(order.placedAt);
    if (!isSale(order) || day < period.start || day > period.end) continue;
    for (const { productId, name, quantity, price } of order.lines) {
      const so = products.get(productId);
      products.set(productId, { productId, name, quantity: (so?.quantity ?? 0) + quantity, amount: (so?.amount ?? 0) + quantity * price });
    }
  }
  return [...products.values()].sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
};

/** Pieces per week over the last four weeks, by product. */
export const weeklySales = (orders: readonly Order[], today: Day): ReadonlyMap<string, number> =>
  new Map(salesByProduct(orders, { start: addDays(today, -27), end: today }).map((p) => [p.productId, p.quantity / 4]));
