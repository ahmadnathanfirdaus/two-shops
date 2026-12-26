import { canBecome, withDelivery, withNote, withStatus, type Order } from "../domain/order.ts";
import type { Clock, OrderRepository } from "../domain/repositories.ts";
import type { DemoNetwork } from "./demo-network.ts";
import type { DemoShops } from "./demo-shops.ts";

export const createDemoOrders = (shops: DemoShops, network: DemoNetwork, clock: Clock): OrderRepository => {
  const change = async (number: string, update: (order: Order) => Order): Promise<Order> => {
    const order = await shops.order(number);
    if (!order) throw new Error(`There is no order ${number}.`);
    const next = update(order);
    await shops.saveOrders([next]);
    return next;
  };
  return {
    list: (shop, signal) => network.request(signal, () => shops.allOrders(shop)),
    find: (number, signal) => network.request(signal, () => shops.order(number)),
    changeStatus: (numbers, status, signal) => network.request(signal, async () => {
      const found = await Promise.all(numbers.map((number) => shops.order(number)));
      const orders = found.filter((order) => order !== null);
      const changed = orders.map((order) => (canBecome(order, status) ? withStatus(order, status, clock.now()) : order));
      await shops.saveOrders(changed.filter((order, i) => order !== orders[i]));
      return changed;
    }),
    moveDelivery: (number, slot, signal) => network.request(signal, () => change(number, (order) => withDelivery(order, slot, clock.now()))),
    addNote: (number, text, signal) => network.request(signal, () => change(number, (order) => withNote(order, text, clock.now()))),
    putBack: (orders, signal) => network.request(signal, () => shops.saveOrders(orders)),
  };
};
