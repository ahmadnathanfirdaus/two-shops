import { afterEach, expect, test, vi } from "vitest";
import type { ViewModel } from "compose-typescript";
import { nextStatus } from "../src/domain/order.ts";
import { DeliveriesModel } from "../src/presentation/deliveries/deliveries-model.ts";
import { OrdersModel } from "../src/presentation/orders/orders-model.ts";
import { ProductFormModel } from "../src/presentation/products/product-form-model.ts";
import { ProductsModel } from "../src/presentation/products/products-model.ts";
import { SalesModel } from "../src/presentation/sales/sales-model.ts";
import { dataOf } from "../src/presentation/shared/load.ts";
import { alive, testShops } from "./helpers.ts";

const models: ViewModel[] = [];
const keep = <T extends ViewModel>(model: T): T => {
  models.push(model);
  return model;
};
afterEach(() => models.splice(0).forEach((model) => model.clear()));

const noViews = { read: () => [], write: () => {}, clear: () => {} };
const ordersModel = async () => {
  const shops = testShops();
  const model = keep(new OrdersModel({ shop: "coffee", views: noViews, ...shops }));
  await vi.waitFor(() => expect(model.orders.value.status).toBe("success"));
  const statusOf = (number: string) => dataOf(model.orders.value)!.find((order) => order.number === number)!.status;
  return { ...shops, model, statusOf, open: dataOf(model.orders.value)!.filter((order) => order.status === "new").slice(0, 2) };
};

test("changing several orders shows at once, and can be undone", async () => {
  const { model, app, orders, open, statusOf } = await ordersModel();
  model.changes.setStatus(open, "packed");
  expect(open.map((order) => statusOf(order.number))).toEqual(["packed", "packed"]);
  await vi.waitFor(() => expect(app.messages.current.value?.text).toBe("2 orders are now packed."));
  app.messages.current.value!.action!.onClick();
  await vi.waitFor(async () => expect((await orders.find(open[0].number, alive))?.status).toBe("new"));
  expect(statusOf(open[1].number)).toBe("new");
});
test("undoing on another page changes that page too", async () => {
  const { model, app, orders, clock, open } = await ordersModel();
  model.changes.setStatus([open[0]], "packed");
  await vi.waitFor(() => expect(app.messages.current.value).not.toBeNull());
  model.clear();
  const next = keep(new OrdersModel({ shop: "coffee", views: noViews, orders, clock, app }));
  const status = () => dataOf(next.orders.value)?.find((order) => order.number === open[0].number)?.status;
  await vi.waitFor(() => expect(status()).toBe("packed"));
  app.messages.current.value!.action!.onClick();
  expect(status()).toBe("new");
});
test("a change that was not saved goes back, and can be tried again", async () => {
  const { model, app, demo, open, statusOf } = await ordersModel();
  demo.failNext();
  model.changes.setStatus([open[0]], nextStatus(open[0])!);
  expect(statusOf(open[0].number)).toBe("packed");
  await vi.waitFor(() => expect(statusOf(open[0].number)).toBe("new"));
  app.messages.current.value!.action!.onClick();
  await vi.waitFor(() => expect(app.messages.current.value?.text).toBe(`${open[0].number} is now packed.`));
  expect(statusOf(open[0].number)).toBe("packed");
});
test("a failed list keeps its error and loads again", async () => {
  const shops = testShops();
  shops.demo.failNext();
  const model = keep(new OrdersModel({ shop: "plants", views: noViews, ...shops }));
  await vi.waitFor(() => expect(model.orders.value.status).toBe("error"));
  model.load();
  await vi.waitFor(() => expect(model.orders.value.status).toBe("success"));
});
test("views keep one place for a name", async () => {
  const { model } = await ordersModel();
  model.saveView({ search: "a" }, "Mine");
  model.saveView({ search: "b" }, "Mine");
  expect(model.ownViews.value).toEqual([{ search: "b", name: "Mine" }]);
  model.removeView("Mine");
  expect(model.ownViews.value).toEqual([]);
});

test("deliveries move to another day, but not into the past", async () => {
  const shops = testShops();
  const model = keep(new DeliveriesModel({ shop: "coffee", ...shops }));
  await vi.waitFor(() => expect(model.orders.value.status).toBe("success"));
  const [today] = model.daysOf(dataOf(model.orders.value)!);
  const order = today.orders[0];
  expect([model.canMoveTo(order, "2026-12-28"), model.canMoveTo(order, "2026-12-29"), model.canMoveTo(order, "2026-12-31")]).toEqual([false, false, true]);
  model.moveToDay(order, "2026-12-31");
  expect(model.daysOf(dataOf(model.orders.value)!)[2].orders.map((o) => o.number)).toContain(order.number);
  await vi.waitFor(async () => expect((await shops.orders.find(order.number, alive))?.delivery.day).toBe("2026-12-31"));
});
test("a plan has two weeks at most", () => {
  const model = keep(new DeliveriesModel({ shop: "coffee", ...testShops() }));
  model.setPeriod({ start: "2026-12-29", end: "2027-03-01" });
  expect(model.period.value).toEqual({ start: "2026-12-29", end: "2027-01-11" });
  model.turn(-1);
  expect(model.period.value.start).toBe("2026-12-15");
});

test("the stock is sent once, with the last number", async () => {
  const shops = testShops();
  const setStock = vi.spyOn(shops.products, "setStock");
  const model = keep(new ProductsModel({ shop: "coffee", ...shops }));
  await vi.waitFor(() => expect(model.shelf.value.status).toBe("success"));
  const [product] = dataOf(model.shelf.value)!.products;
  for (const more of [1, 2, 3]) model.setStock({ ...product, stock: product.stock + more - 1 }, product.stock + more);
  await vi.waitFor(() => expect(setStock).toHaveBeenCalled(), 2000);
  expect(setStock.mock.calls.map(([id, stock]) => [id, stock])).toEqual([[product.id, product.stock + 3]]);
});
test("products are found by tag, category, and stock", async () => {
  const model = keep(new ProductsModel({ shop: "plants", ...testShops() }));
  await vi.waitFor(() => expect(model.shelf.value.status).toBe("success"));
  const shelf = dataOf(model.shelf.value)!;
  model.query.value = "bees";
  model.categoryId.value = "garden";
  expect(model.shown(shelf).map((p) => p.name)).toEqual(["Lavender 'Hidcote'", "Purple coneflower"]);
  model.clearFilters();
  model.onlyLow.value = true;
  expect(model.shown(shelf).every((p) => p.stock <= p.reorderAt)).toBe(true);
});

test("a new product is checked, saved, and handed on", async () => {
  const shops = testShops();
  const onSaved = vi.fn();
  const model = keep(new ProductFormModel({ id: null, shop: "coffee", products: shops.products, onSaved }));
  expect(await model.form.submit()).toBe(false);
  expect(Object.keys(model.form.errors).sort()).toEqual(["categoryId", "name", "price", "sku"]);
  model.form.set("name", " Skerry Decaf ");
  model.form.set("sku", "cof-101");
  model.form.set("price", "11,5");
  model.form.set("categoryId", "decaf");
  expect(await model.form.submit()).toBe(false);
  expect(model.form.errors.sku).toBe("Another product has this number.");
  model.form.set("sku", "cof-131");
  expect(await model.form.submit()).toBe(true);
  expect(onSaved.mock.calls[0][0]).toMatchObject({ id: "cof-131", sku: "COF-131", name: "Skerry Decaf", price: 1150, shop: "coffee" });
});

test("sales have a year to compare with, unless the shop did not exist", async () => {
  const model = keep(new SalesModel({ shop: "coffee", ...testShops() }));
  await vi.waitFor(() => expect(model.sales.value.status).toBe("success"));
  const own = model.ofShop(dataOf(model.sales.value)!, "coffee");
  const month = model.report(own);
  expect([month.steps.length, month.before.length, model.rangeId]).toEqual([28, 28, "month"]);
  model.period.value = { start: "2024-12-30", end: "2026-12-29" };
  expect([model.report(own).yearBefore, model.rangeId]).toEqual([null, null]);
});
