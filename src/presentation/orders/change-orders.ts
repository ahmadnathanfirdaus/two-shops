import type { MutableState, UiState, ViewModelScope } from "compose-typescript";
import { canBecome, withStatus, type Order, type OrderStatus } from "../../domain/order.ts";
import type { Clock, OrderRepository } from "../../domain/repositories.ts";
import type { AppModel } from "../app-model.ts";
import { count } from "../shared/format.ts";
import { updateData } from "../shared/load.ts";
import { STATUS_RESULTS } from "./order-status.ts";

export const replaceOrders = (orders: readonly Order[], changed: readonly Order[]): Order[] => {
  const byNumber = new Map(changed.map((order) => [order.number, order]));
  return orders.map((order) => byNumber.get(order.number) ?? order);
};

export interface OrderChangesOptions {
  orders: MutableState<UiState<Order[]>>;
  scope: ViewModelScope;
  repository: OrderRepository;
  clock: Clock;
  app: AppModel;
}
/**
 * Changes orders on a page that shows some of them: at once, back again when it could not be saved, and with a way to take it
 * back. Today, the orders, and the deliveries do it the same way.
 */
export class OrderChanges {
  private readonly o: OrderChangesOptions;

  constructor(options: OrderChangesOptions) {
    this.o = options;
    const { app, scope } = options;
    const stop = app.onOrdersPutBack((orders) => this.show(orders));
    scope.launch((signal) => signal.addEventListener("abort", stop, { once: true }));
  }

  setStatus = (chosen: readonly Order[], status: OrderStatus): void => {
    const { clock, repository } = this.o;
    const before = chosen.filter((order) => canBecome(order, status));
    if (!before.length) return;
    const text = before.length === 1 ? `${before[0].number} is now ${STATUS_RESULTS[status]}.` : `${count(before.length, "order")} are now ${STATUS_RESULTS[status]}.`;
    this.change(before, before.map((order) => withStatus(order, status, clock.now())), text, (signal) => repository.changeStatus(before.map((order) => order.number), status, signal));
  };

  change(before: readonly Order[], after: readonly Order[], text: string, save: (signal: AbortSignal) => Promise<unknown>): void {
    const { scope, app } = this.o;
    this.show(after);
    scope.launch(async (signal) => {
      try {
        await save(signal);
        if (!signal.aborted) app.tellWithUndo(text, () => this.putBack(before, after));
      } catch {
        if (signal.aborted) return;
        this.show(before);
        app.messages.show({ text: "The change was not saved. Everything is as it was.", action: { label: "Try again", onClick: () => this.change(before, after, text, save) }, dismissLabel: "Close" });
      }
    });
  }

  private putBack(before: readonly Order[], after: readonly Order[]): void {
    const { app, repository } = this.o;
    app.tellOrdersPutBack(before);
    // The message can outlive the page, and the page its scope. What was promised still has to be done.
    const { signal } = new AbortController();
    repository.putBack(before, signal).then(() => app.messages.show("Undone."), () => {
      app.tellOrdersPutBack(after);
      app.messages.show({ text: "This could not be undone.", action: { label: "Try again", onClick: () => this.putBack(before, after) }, dismissLabel: "Close" });
    });
  }
  private show(orders: readonly Order[]): void {
    updateData(this.o.orders, (all) => replaceOrders(all, orders));
  }
}
