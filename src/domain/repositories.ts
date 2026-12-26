import type { DateTime, Day } from "./calendar.ts";
import type { DeliverySlot, Order, OrderStatus } from "./order.ts";
import type { Category, Product } from "./product.ts";
import type { ShopId } from "./shop.ts";

/**
 * What the app needs from a place that keeps orders and products. The layer data decides where that is. Here it is the browser;
 * a server only needs another file that does the same.
 */
export interface OrderRepository {
  list(shop: ShopId, signal: AbortSignal): Promise<Order[]>;
  /** null for a number that does not exist. */
  find(number: string, signal: AbortSignal): Promise<Order | null>;
  /** Gives back the orders as they are now. Those that cannot become `status` stay as they were. */
  changeStatus(numbers: readonly string[], status: OrderStatus, signal: AbortSignal): Promise<Order[]>;
  moveDelivery(number: string, slot: DeliverySlot, signal: AbortSignal): Promise<Order>;
  addNote(number: string, text: string, signal: AbortSignal): Promise<Order>;
  /** Puts orders back as they were, for undoing. */
  putBack(orders: readonly Order[], signal: AbortSignal): Promise<void>;
}
export interface ProductRepository {
  list(shop: ShopId, signal: AbortSignal): Promise<Product[]>;
  find(id: string, signal: AbortSignal): Promise<Product | null>;
  categories(shop: ShopId, signal: AbortSignal): Promise<Category[]>;
  /** Tags that products of this shop can have. */
  tags(shop: ShopId, signal: AbortSignal): Promise<string[]>;
  setStock(id: string, stock: number, signal: AbortSignal): Promise<Product>;
  /** A new product, or an old one with other values. */
  save(product: Product, signal: AbortSignal): Promise<Product>;
  isSkuTaken(sku: string, exceptId: string | null, signal: AbortSignal): Promise<boolean>;
}
/** The time in the shops. */
export interface Clock {
  now(): DateTime;
  today(): Day;
}
/** What only a demonstration has: the network it does not have, and beginning again. */
export interface Demo {
  /** The next request fails, once. */
  failNext(): void;
  willFail(): boolean;
  setSlow(isSlow: boolean): void;
  /** Forgets everything that was changed. */
  startOver(): Promise<void>;
}
/** Arrangements of a table that somebody gave a name. */
export interface ViewStore {
  read(table: string): readonly unknown[];
  write(table: string, views: readonly unknown[]): void;
  clear(): void;
}
