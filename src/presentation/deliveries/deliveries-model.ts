import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import { addDays, dayOf, daysIn, timeOf, type DateTime, type Day, type Period } from "../../domain/calendar.ts";
import { isOpen, withDelivery, type DeliveryMethod, type DeliverySlot, type Order } from "../../domain/order.ts";
import type { Clock, OrderRepository } from "../../domain/repositories.ts";
import type { ShopId } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { OrderChanges } from "../orders/change-orders.ts";
import { dayInText } from "../shared/format.ts";
import { loadInto } from "../shared/load.ts";

export interface DeliveriesModelOptions {
  shop: ShopId;
  orders: OrderRepository;
  clock: Clock;
  app: AppModel;
}
export interface PlannedDay {
  day: Day;
  /** By time, and what is done already comes last. */
  orders: Order[];
  /** How many of them the van has to drive. */
  stops: number;
}
/** More days than this are a list and no plan. */
export const MAX_DAYS = 14;

export class DeliveriesModel extends ViewModel {
  readonly shop: ShopId;
  readonly today: Day;
  readonly orders = mutableStateOf<UiState<Order[]>>(UiState.loading);
  readonly period;
  readonly method = mutableStateOf<DeliveryMethod | null>(null);
  /** The order whose day is being chosen without dragging. */
  readonly movingNumber = mutableStateOf<string | null>(null);
  private readonly now: DateTime;
  private readonly changes: OrderChanges;
  private readonly options: DeliveriesModelOptions;

  constructor(options: DeliveriesModelOptions) {
    super();
    const { shop, orders, clock, app } = options;
    this.options = options;
    this.shop = shop;
    this.now = clock.now();
    this.today = dayOf(this.now);
    this.period = mutableStateOf<Period>({ start: this.today, end: addDays(this.today, 6) });
    this.changes = new OrderChanges({ orders: this.orders, scope: this.viewModelScope, repository: orders, clock, app });
    loadInto(this.orders, this.viewModelScope, (signal) => orders.list(shop, signal));
  }

  setPeriod = ({ start, end }: Period): void => { this.period.value = { start, end: end > addDays(start, MAX_DAYS - 1) ? addDays(start, MAX_DAYS - 1) : end }; };
  /** Forward and back by as many days as there are on the page. */
  turn = (direction: 1 | -1): void => {
    const { start, end } = this.period.value;
    const length = daysIn({ start, end }).length * direction;
    this.period.value = { start: addDays(start, length), end: addDays(end, length) };
  };

  daysOf = (orders: readonly Order[]): PlannedDay[] => {
    const byDay = new Map(daysIn(this.period.value).map((day) => [day, [] as Order[]]));
    for (const order of orders) {
      if (order.channel === "counter" || order.status === "cancelled" || (this.method.value && order.delivery.method !== this.method.value)) continue;
      byDay.get(order.delivery.day)?.push(order);
    }
    return [...byDay].map(([day, list]) => ({
      day, stops: list.filter((order) => order.delivery.method === "van").length,
      orders: list.sort((a, b) => Number(!isOpen(a)) - Number(!isOpen(b)) || a.delivery.from.localeCompare(b.delivery.from) || a.number.localeCompare(b.number)),
    }));
  };
  /** Promised for days that are over, and not on the page unless somebody goes back. */
  lateOf = (orders: readonly Order[]): Order[] => orders.filter((order) => isOpen(order) && order.delivery.day < this.today);
  isPast = (order: Order): boolean => order.delivery.day < this.today || (order.delivery.day === this.today && order.delivery.to < timeOf(this.now));
  canMoveTo = (order: Order, day: Day): boolean => isOpen(order) && day >= this.today && day !== order.delivery.day;

  move = (order: Order, slot: DeliverySlot): void => {
    const { clock, orders } = this.options;
    this.movingNumber.value = null;
    this.changes.change([order], [withDelivery(order, slot, clock.now())], `${order.number} now leaves ${dayInText(slot.day, this.today)}.`, (signal) => orders.moveDelivery(order.number, slot, signal));
  };
  moveToDay = (order: Order, day: Day): void => this.move(order, { day, from: order.delivery.from, to: order.delivery.to });
}
