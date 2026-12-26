import { addDays, dayOf, type DateTime, type Day } from "./calendar.ts";
import { isLate, isOpen, type Order } from "./order.ts";
import { daysLeft, stockLevel, type Product } from "./product.ts";

/** What has to be done, by what goes wrong first when nobody does it. */
export interface TodayWork {
  /** Promised for a day that is over. */
  late: readonly Order[];
  /** Leaves today and is not packed yet. */
  toPack: readonly Order[];
  /** Packed, and leaves or is collected today. */
  toHandOver: readonly Order[];
  /** Leaves tomorrow and is not packed yet. */
  tomorrow: readonly Order[];
}
const byWindow = (a: Order, b: Order): number => a.delivery.day.localeCompare(b.delivery.day) || a.delivery.from.localeCompare(b.delivery.from) || a.number.localeCompare(b.number);

export const workOf = (orders: readonly Order[], now: DateTime): TodayWork => {
  const today: Day = dayOf(now);
  const open = orders.filter(isOpen).sort(byWindow);
  const on = (day: Day, status: Order["status"]) => open.filter((order) => order.delivery.day === day && order.status === status);
  return { late: open.filter((order) => isLate(order, today)), toPack: on(today, "new"), toHandOver: on(today, "packed"), tomorrow: on(addDays(today, 1), "new") };
};
export const countOfWork = ({ late, toPack, toHandOver }: TodayWork): number => late.length + toPack.length + toHandOver.length;

export interface LowProduct {
  product: Product;
  /** Pieces in orders that are not packed yet. */
  promised: number;
  /** null when nothing was sold lately. */
  days: number | null;
}
/** What runs out first comes first. Products that are not sold any more do not count. */
export const lowStock = (products: readonly Product[], orders: readonly Order[], weekly: ReadonlyMap<string, number>): LowProduct[] => {
  const promised = new Map<string, number>();
  for (const order of orders) {
    if (order.status !== "new") continue;
    for (const line of order.lines) promised.set(line.productId, (promised.get(line.productId) ?? 0) + line.quantity);
  }
  return products.filter((product) => product.isOnSale && stockLevel(product) !== "enough")
    .map((product) => ({ product, promised: promised.get(product.id) ?? 0, days: daysLeft(product.stock, weekly.get(product.id) ?? 0) }))
    .sort((a, b) => (a.days ?? 999) - (b.days ?? 999) || a.product.name.localeCompare(b.product.name));
};
