import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import { addDays, dayOf, monthsBefore, periodBefore, yearBefore, type Day, type Period } from "../../domain/calendar.ts";
import type { Order } from "../../domain/order.ts";
import type { Clock, OrderRepository } from "../../domain/repositories.ts";
import { salesByDay, salesByProduct, salesInSteps, stepSizeFor, totalOf, type ProductSales, type SalesByDay, type SalesStep, type StepSize } from "../../domain/sales.ts";
import { SHOP_IDS, type ShopId } from "../../domain/shop.ts";
import { loadInto } from "../shared/load.ts";

export const RANGES = [
  { id: "month", label: "4 weeks", days: 28 },
  { id: "quarter", label: "13 weeks", days: 91 },
  { id: "year", label: "12 months", days: null },
] as const;
export type RangeId = (typeof RANGES)[number]["id"];

export interface SalesReport {
  size: StepSize;
  steps: SalesStep[];
  /** What was sold in the same step a year earlier. */
  before: number[];
  total: { amount: number; orders: number };
  /** null when there is not a whole year of orders before that. */
  yearBefore: { amount: number; orders: number } | null;
}
export interface ComparedProduct extends ProductSales {
  /** In the same number of days right before. */
  before: number;
}
interface ShopSales {
  shop: ShopId;
  orders: Order[];
  byDay: SalesByDay;
}

export class SalesModel extends ViewModel {
  readonly shop: ShopId;
  readonly today: Day;
  readonly sales = mutableStateOf<UiState<ShopSales[]>>(UiState.loading);
  readonly period;
  /** At most as many as can be compared at a glance. */
  readonly chosenProducts = mutableStateOf<readonly string[]>([]);

  constructor({ shop, orders, clock }: { shop: ShopId; orders: OrderRepository; clock: Clock }) {
    super();
    this.shop = shop;
    this.today = dayOf(clock.now());
    this.period = mutableStateOf<Period>(this.rangeOf("month"));
    loadInto(this.sales, this.viewModelScope, (signal) => Promise.all(SHOP_IDS.map(async (id): Promise<ShopSales> => {
      const list = await orders.list(id, signal);
      return { shop: id, orders: list, byDay: salesByDay(list) };
    })));
  }

  rangeOf = (id: RangeId): Period => {
    const { days } = RANGES.find((range) => range.id === id)!;
    return { start: days === null ? monthsBefore(this.today, 11) : addDays(this.today, 1 - days), end: this.today };
  };
  setRange = (id: RangeId): void => { this.period.value = this.rangeOf(id); };
  get rangeId(): RangeId | null {
    const { start, end } = this.period.value;
    return RANGES.find(({ id }) => this.rangeOf(id).start === start && this.rangeOf(id).end === end)?.id ?? null;
  }
  ofShop = (sales: readonly ShopSales[], shop: ShopId): ShopSales => sales.find((s) => s.shop === shop)!;

  report = ({ byDay, orders }: ShopSales): SalesReport => {
    const period = this.period.value;
    const size = stepSizeFor(period);
    const steps = salesInSteps(byDay, period, size);
    const earlier = yearBefore(period);
    const hasYearBefore = orders.length > 0 && dayOf(orders[0].placedAt) <= addDays(earlier.start, 3);
    return {
      size, steps, before: hasYearBefore ? steps.map((step) => totalOf(byDay, yearBefore(step)).amount) : [], total: totalOf(byDay, period), yearBefore: hasYearBefore ? totalOf(byDay, earlier) : null,
    };
  };
  products = ({ orders }: ShopSales): ComparedProduct[] => {
    const before = new Map(salesByProduct(orders, periodBefore(this.period.value)).map((p) => [p.productId, p.amount]));
    return salesByProduct(orders, this.period.value).map((p) => ({ ...p, before: before.get(p.productId) ?? 0 }));
  };
  /** Pieces of a product in each step of the period. */
  piecesOf = ({ orders }: ShopSales, productId: string): SalesStep[] => {
    const days = new Map<Day, { day: Day; amount: number; orders: number }>();
    for (const order of orders) {
      const day = dayOf(order.placedAt);
      const line = order.status === "cancelled" ? undefined : order.lines.find((l) => l.productId === productId);
      if (line) days.set(day, { day, amount: (days.get(day)?.amount ?? 0) + line.quantity, orders: 0 });
    }
    return salesInSteps(days, this.period.value, stepSizeFor(this.period.value));
  };
}
