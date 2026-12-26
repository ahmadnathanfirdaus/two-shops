import { dayOf, type DateTime, type Day, type Time } from "./calendar.ts";
import type { ShopId } from "./shop.ts";

export const ORDER_STATUSES = ["new", "packed", "sent", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const CHANNELS = ["web", "phone", "counter"] as const;
export type Channel = (typeof CHANNELS)[number];
/** The van is our own, a courier takes what is far away, and some people come by. */
export const DELIVERY_METHODS = ["van", "courier", "collect"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  town: string;
}
export interface OrderLine {
  productId: string;
  name: string;
  quantity: number;
  /** In pence, for one, on the day of the order. */
  price: number;
}
export interface Delivery {
  method: DeliveryMethod;
  day: Day;
  from: Time;
  to: Time;
  /** In pence. */
  fee: number;
}
export type OrderEvent =
  | { type: "status"; at: DateTime; status: OrderStatus }
  | { type: "moved"; at: DateTime; from: Day; to: Day }
  | { type: "note"; at: DateTime; text: string };

export interface Order {
  number: string;
  shop: ShopId;
  placedAt: DateTime;
  channel: Channel;
  customer: Customer;
  lines: readonly OrderLine[];
  delivery: Delivery;
  status: OrderStatus;
  /** The oldest first. */
  events: readonly OrderEvent[];
}

export const itemCount = (order: Order): number => order.lines.reduce((sum, line) => sum + line.quantity, 0);
export const goodsTotal = (order: Order): number => order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0);
export const orderTotal = (order: Order): number => goodsTotal(order) + order.delivery.fee;

export const isOpen = (order: Order): boolean => order.status !== "delivered" && order.status !== "cancelled";
/** It should have been there before today. */
export const isLate = (order: Order, today: Day): boolean => isOpen(order) && order.delivery.day < today;
export const daysWaiting = (order: Order, today: Day): number => (Date.parse(today) - Date.parse(dayOf(order.placedAt))) / 86_400_000;

/** What usually happens next, or null when nothing is left to do. What is collected is never on its way. */
export const nextStatus = (order: Order): OrderStatus | null => {
  if (order.status === "new") return "packed";
  if (order.status === "packed") return order.delivery.method === "collect" ? "delivered" : "sent";
  return order.status === "sent" ? "delivered" : null;
};
/** Where an order can go from here. What was handed over stays handed over. */
export const canBecome = (order: Order, status: OrderStatus): boolean => {
  if (order.status === status || !isOpen(order)) return false;
  return !(status === "sent" && order.delivery.method === "collect");
};

export const withStatus = (order: Order, status: OrderStatus, at: DateTime): Order =>
  ({ ...order, status, events: [...order.events, { type: "status", at, status }] });
export const withNote = (order: Order, text: string, at: DateTime): Order =>
  ({ ...order, events: [...order.events, { type: "note", at, text }] });

export interface DeliverySlot {
  day: Day;
  from: Time;
  to: Time;
}
export const withDelivery = (order: Order, slot: DeliverySlot, at: DateTime): Order => {
  const delivery = { ...order.delivery, ...slot };
  if (slot.day === order.delivery.day) return { ...order, delivery };
  return { ...order, delivery, events: [...order.events, { type: "moved", at, from: order.delivery.day, to: slot.day }] };
};

const MAX_NOTE = 280;
/** The note as it will be kept, or null when there is nothing to keep. */
export const cleanNote = (text: string): string | null => text.trim().replace(/\s+/g, " ").slice(0, MAX_NOTE) || null;
