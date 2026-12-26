import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import { dayOf, type DateTime } from "../../domain/calendar.ts";
import { nextStatus, type Order } from "../../domain/order.ts";
import type { Product } from "../../domain/product.ts";
import type { Clock, OrderRepository, ProductRepository } from "../../domain/repositories.ts";
import { salesOfToday, weeklySales, type TodaySales } from "../../domain/sales.ts";
import { otherShop, type ShopId } from "../../domain/shop.ts";
import { countOfWork, lowStock, workOf, type LowProduct, type TodayWork } from "../../domain/today.ts";
import type { AppModel } from "../app-model.ts";
import { OrderChanges } from "../orders/change-orders.ts";
import { loadInto } from "../shared/load.ts";

export interface TodayModelOptions {
  shop: ShopId;
  orders: OrderRepository;
  products: ProductRepository;
  clock: Clock;
  app: AppModel;
}
export interface OtherShopToday {
  shop: ShopId;
  toDo: number;
  sales: TodaySales;
}

export class TodayModel extends ViewModel {
  readonly shop: ShopId;
  readonly now: DateTime;
  readonly orders = mutableStateOf<UiState<Order[]>>(UiState.loading);
  readonly products = mutableStateOf<UiState<Product[]>>(UiState.loading);
  readonly other = mutableStateOf<UiState<OtherShopToday>>(UiState.loading);
  private readonly changes: OrderChanges;

  constructor({ shop, orders, products, clock, app }: TodayModelOptions) {
    super();
    this.shop = shop;
    this.now = clock.now();
    this.changes = new OrderChanges({ orders: this.orders, scope: this.viewModelScope, repository: orders, clock, app });
    loadInto(this.orders, this.viewModelScope, (signal) => orders.list(shop, signal));
    loadInto(this.products, this.viewModelScope, (signal) => products.list(shop, signal));
    loadInto(this.other, this.viewModelScope, async (signal) => {
      const theirs = await orders.list(otherShop(shop), signal);
      return { shop: otherShop(shop), toDo: countOfWork(workOf(theirs, this.now)), sales: salesOfToday(theirs, this.now) };
    });
  }

  workIn = (orders: readonly Order[]): TodayWork => workOf(orders, this.now);
  salesIn = (orders: readonly Order[]): TodaySales => salesOfToday(orders, this.now);
  lowIn = (products: readonly Product[], orders: readonly Order[]): LowProduct[] => lowStock(products, orders, weeklySales(orders, dayOf(this.now)));

  /** What usually happens next to these orders. All of them are at the same place. */
  advance = (orders: readonly Order[]): void => {
    const next = orders[0] && nextStatus(orders[0]);
    if (next) this.changes.setStatus(orders, next);
  };
}
