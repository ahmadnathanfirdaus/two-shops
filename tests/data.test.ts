import { expect, test } from "vitest";
import { createMemoryChanges } from "../src/data/changes-store.ts";
import { makeOrders } from "../src/data/seed/orders.ts";
import { makeProducts } from "../src/data/seed/products.ts";
import { CATEGORIES } from "../src/data/seed/catalogue.ts";
import { placesIn } from "../src/domain/product.ts";
import { SHOP_IDS } from "../src/domain/shop.ts";
import { NOW, alive, testShops } from "./helpers.ts";

test("the same seed gives the same shop, and a later visit only adds to it", () => {
  const first = makeOrders("coffee", "2026-10-01", "2026-12-20T12:00");
  expect(makeOrders("coffee", "2026-10-01", "2026-12-20T12:00")).toEqual(first);
  const later = makeOrders("coffee", "2026-10-01", "2026-12-27T12:00");
  expect(later.length).toBeGreaterThan(first.length);
  expect(later.slice(0, first.length).map((order) => [order.number, order.customer.name, order.placedAt])).toEqual(first.map((order) => [order.number, order.customer.name, order.placedAt]));
});
test("nothing has happened that is still to come", () => {
  for (const shop of SHOP_IDS) {
    const orders = makeOrders(shop, "2026-11-01", NOW);
    expect(orders.flatMap((order) => order.events).filter((event) => event.at > NOW)).toEqual([]);
    expect(new Set(orders.map((order) => order.number)).size).toBe(orders.length);
    expect(orders.filter((order) => order.delivery.day < order.placedAt.slice(0, 10))).toEqual([]);
  }
});
test("every product has a category that exists", () => {
  for (const shop of SHOP_IDS) {
    const places = placesIn(CATEGORIES[shop]).map((place) => place.id);
    expect(makeProducts(shop).filter((product) => !places.includes(product.categoryId))).toEqual([]);
  }
});

test("changes are there after a reload, and gone after starting over", async () => {
  const changes = createMemoryChanges();
  const before = testShops(changes);
  const open = (await before.orders.list("coffee", alive)).find((order) => order.status === "new")!;
  await before.orders.changeStatus([open.number], "packed", alive);
  const after = testShops(changes);
  expect((await after.orders.find(open.number, alive))?.status).toBe("packed");
  await after.demo.startOver();
  expect((await after.orders.find(open.number, alive))?.status).toBe("new");
});
test("an order that was handed over stays as it is", async () => {
  const { orders } = testShops();
  const done = (await orders.list("plants", alive)).find((order) => order.status === "delivered")!;
  expect(await orders.changeStatus([done.number], "cancelled", alive)).toEqual([done]);
});
test("the next request fails once", async () => {
  const { demo, products } = testShops();
  demo.failNext();
  await expect(products.list("coffee", alive)).rejects.toThrow();
  expect((await products.list("coffee", alive)).length).toBeGreaterThan(10);
});
test("an SKU is taken in both shops, whatever its capitals", async () => {
  const { products } = testShops();
  expect([await products.isSkuTaken("plt-101", null, alive), await products.isSkuTaken("PLT-101", "plt-101", alive), await products.isSkuTaken("PLT-999", null, alive)]).toEqual([true, false, false]);
});
