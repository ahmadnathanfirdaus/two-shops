import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import type { DataTableView } from "compose-typescript";
import { dayOf, type Day } from "../../domain/calendar.ts";
import type { Order } from "../../domain/order.ts";
import type { Clock, OrderRepository, ViewStore } from "../../domain/repositories.ts";
import type { ShopId } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { loadInto } from "../shared/load.ts";
import { OrderChanges } from "./change-orders.ts";

export interface OrdersModelOptions {
  shop: ShopId;
  orders: OrderRepository;
  views: ViewStore;
  clock: Clock;
  app: AppModel;
}
export interface NamedView extends DataTableView {
  name: string;
}
const isNamedView = (view: unknown): view is NamedView => typeof (view as Partial<NamedView> | null)?.name === "string";

export class OrdersModel extends ViewModel {
  readonly shop: ShopId;
  readonly today: Day;
  readonly orders = mutableStateOf<UiState<Order[]>>(UiState.loading);
  /** Views that somebody made, in the order in which they were made. */
  readonly ownViews;
  /** The order in the panel at the side. */
  readonly peekedNumber = mutableStateOf<string | null>(null);
  readonly changes: OrderChanges;
  private readonly views: ViewStore;
  private readonly repository: OrderRepository;

  constructor({ shop, orders, views, clock, app }: OrdersModelOptions) {
    super();
    this.shop = shop;
    this.today = dayOf(clock.now());
    this.views = views;
    this.repository = orders;
    this.ownViews = mutableStateOf<readonly NamedView[]>(views.read(`orders-${shop}`).filter(isNamedView));
    this.changes = new OrderChanges({ orders: this.orders, scope: this.viewModelScope, repository: orders, clock, app });
    this.load();
  }

  load = (): void => loadInto(this.orders, this.viewModelScope, (signal) => this.repository.list(this.shop, signal));
  peek = (number: string | null): void => { this.peekedNumber.value = number; };

  /** Another one with the same name takes the place of the old one. */
  saveView = (view: DataTableView, name: string): void => {
    const own: NamedView = { ...view, name };
    const others = this.ownViews.value.filter((v) => v.name !== name);
    this.keep([...others, own]);
  };
  removeView = (name: string): void => this.keep(this.ownViews.value.filter((view) => view.name !== name));
  private keep(views: readonly NamedView[]): void {
    this.ownViews.value = views;
    this.views.write(`orders-${this.shop}`, views);
  }
}
