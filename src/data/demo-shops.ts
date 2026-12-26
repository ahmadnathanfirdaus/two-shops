import { addDays, type Day } from "../domain/calendar.ts";
import type { Order } from "../domain/order.ts";
import type { Product } from "../domain/product.ts";
import type { Clock } from "../domain/repositories.ts";
import { SHOP_IDS, type ShopId } from "../domain/shop.ts";
import type { ChangesStore } from "./changes-store.ts";

const FIRST_DAY = "first day";
const DAYS_BEFORE = 730;
const orderKey = (number: string) => `order ${number}`;
const productKey = (id: string) => `product ${id}`;

/**
 * Both shops as they would be on a server. Everything is made from a seed when the page opens, which takes a moment and no
 * storage. Only what people changed is kept, and laid over it.
 */
export class DemoShops {
  private readonly changes: ChangesStore;
  private readonly clock: Clock;
  private readonly orders = new Map<ShopId, Map<string, Order>>();
  private readonly products = new Map<string, Product>();
  private ready: Promise<void> | null = null;

  constructor(changes: ChangesStore, clock: Clock) {
    this.changes = changes;
    this.clock = clock;
  }

  async allOrders(shop: ShopId): Promise<Order[]> {
    await this.open();
    return [...this.orders.get(shop)!.values()];
  }
  async order(number: string): Promise<Order | null> {
    await this.open();
    for (const orders of this.orders.values()) {
      const found = orders.get(number);
      if (found) return found;
    }
    return null;
  }
  async allProducts(): Promise<Product[]> {
    await this.open();
    return [...this.products.values()];
  }
  async product(id: string): Promise<Product | null> {
    await this.open();
    return this.products.get(id) ?? null;
  }

  async saveOrders(orders: readonly Order[]): Promise<void> {
    await this.open();
    await this.changes.write(orders.map((order) => [orderKey(order.number), order] as const));
    for (const order of orders) this.orders.get(order.shop)!.set(order.number, order);
  }
  async saveProduct(product: Product): Promise<void> {
    await this.open();
    await this.changes.write([[productKey(product.id), product]]);
    this.products.set(product.id, product);
  }
  async startOver(): Promise<void> {
    await this.changes.clear();
    this.ready = null;
  }

  private open(): Promise<void> {
    this.ready ??= this.make().catch((error: unknown) => {
      this.ready = null;
      throw error;
    });
    return this.ready;
  }
  private async make(): Promise<void> {
    // Only a demonstration has a seed, so it is not a part of the app itself.
    const [changed, { makeOrders }, { makeProducts }] = await Promise.all([this.changes.readAll(), import("./seed/orders.ts"), import("./seed/products.ts")]);
    let firstDay = changed.get(FIRST_DAY) as Day | undefined;
    if (!firstDay) {
      firstDay = addDays(this.clock.today(), -DAYS_BEFORE);
      await this.changes.write([[FIRST_DAY, firstDay]]);
    }
    this.products.clear();
    for (const shop of SHOP_IDS) {
      this.orders.set(shop, new Map(makeOrders(shop, firstDay, this.clock.now()).map((order) => [order.number, order])));
      for (const product of makeProducts(shop)) this.products.set(product.id, product);
    }
    for (const [key, value] of changed) {
      if (key.startsWith("order ")) {
        const order = value as Order;
        this.orders.get(order.shop)?.set(order.number, order);
      } else if (key.startsWith("product ")) {
        const product = value as Product;
        this.products.set(product.id, product);
      }
    }
  }
}
