import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import { dayOf, type Day } from "../../domain/calendar.ts";
import { cleanNote, withDelivery, withNote, type DeliverySlot, type Order, type OrderStatus } from "../../domain/order.ts";
import type { Clock, OrderRepository } from "../../domain/repositories.ts";
import type { AppModel } from "../app-model.ts";
import { dayInText } from "../shared/format.ts";
import { dataOf, loadInto } from "../shared/load.ts";
import { OrderChanges } from "./change-orders.ts";

export interface OrderModelOptions {
  number: string;
  orders: OrderRepository;
  clock: Clock;
  app: AppModel;
}
/** One order. It is a list with one or no order in it, so it changes in the same way as on the other pages. */
export class OrderModel extends ViewModel {
  readonly number: string;
  readonly today: Day;
  readonly order = mutableStateOf<UiState<Order[]>>(UiState.loading);
  readonly note = mutableStateOf("");
  readonly isMoving = mutableStateOf(false);
  private readonly changes: OrderChanges;
  private readonly repository: OrderRepository;
  private readonly clock: Clock;

  constructor({ number, orders, clock, app }: OrderModelOptions) {
    super();
    this.number = number;
    this.clock = clock;
    this.repository = orders;
    this.today = dayOf(clock.now());
    this.changes = new OrderChanges({ orders: this.order, scope: this.viewModelScope, repository: orders, clock, app });
    loadInto(this.order, this.viewModelScope, async (signal) => {
      const found = await orders.find(number, signal);
      return found ? [found] : [];
    });
  }
  private get shown(): Order | undefined { return dataOf(this.order.value)?.[0]; }

  setStatus = (orders: readonly Order[], status: OrderStatus): void => this.changes.setStatus(orders, status);

  addNote = (): void => {
    const text = cleanNote(this.note.value);
    const order = this.shown;
    if (!text || !order) return;
    this.note.value = "";
    this.changes.change([order], [withNote(order, text, this.clock.now())], "Note added.", (signal) => this.repository.addNote(order.number, text, signal));
  };
  move = (slot: DeliverySlot): void => {
    const order = this.shown;
    this.isMoving.value = false;
    if (order) this.changes.change([order], [withDelivery(order, slot, this.clock.now())], `${order.number} now leaves ${dayInText(slot.day, this.today)}.`, (signal) => this.repository.moveDelivery(order.number, slot, signal));
  };
}
