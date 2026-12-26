import { describe, expect, test } from "vitest";
import { addDays, daysIn, monthsBefore, periodBefore, timeOfMinutes, weekOf, weekdayOf, yearBefore } from "../src/domain/calendar.ts";
import { canBecome, cleanNote, isLate, nextStatus, orderTotal, withDelivery, withStatus, type Order } from "../src/domain/order.ts";
import { daysLeft, idsBelow, penceFrom, placesIn, stockLevel, validStock } from "../src/domain/product.ts";
import { changeFrom, salesByDay, salesByProduct, salesInSteps, salesOfToday, stepSizeFor } from "../src/domain/sales.ts";
import { findEverywhere, fits } from "../src/domain/search.ts";
import { DEFAULT_SETTINGS, readSettings } from "../src/domain/settings.ts";
import { orderNumberFrom } from "../src/domain/slip.ts";
import { fittingMarks } from "../src/presentation/shared/chart-frame.ts";
import { lowStock, workOf } from "../src/domain/today.ts";

const order = (change: Partial<Order> = {}): Order => ({
  number: "H-5000", shop: "coffee", placedAt: "2026-12-28T10:00", channel: "web", status: "new",
  customer: { id: "c1", name: "Zoltán Kovács", email: "z@example.com", phone: "555 0100", address: "1 Mill Lane", town: "Saltby" },
  lines: [{ productId: "a", name: "A", quantity: 2, price: 500 }, { productId: "b", name: "B", quantity: 1, price: 250 }],
  delivery: { method: "van", day: "2026-12-29", from: "09:00", to: "11:00", fee: 350 },
  events: [{ type: "status", at: "2026-12-28T10:00", status: "new" }], ...change,
});
const product = (change = {}) => ({ id: "a", shop: "coffee" as const, sku: "COF-101", name: "A", categoryId: "x", price: 500, stock: 3, reorderAt: 5, tags: [], description: "", isOnSale: true, picture: null, ...change });

describe("days", () => {
  test("go over the ends of months and years", () => {
    expect([addDays("2026-12-31", 1), addDays("2028-03-01", -1), monthsBefore("2026-02-14", 11), monthsBefore("2026-12-29", 11)]).toEqual(["2027-01-01", "2028-02-29", "2025-03-01", "2026-01-01"]);
  });
  test("weeks begin on Monday", () => {
    expect([weekdayOf("2026-12-27"), weekOf("2026-12-27")]).toEqual([7, { start: "2026-12-21", end: "2026-12-27" }]);
  });
  test("a period is compared with one of the same length and weekdays", () => {
    const period = { start: "2026-12-02", end: "2026-12-29" } as const;
    expect([daysIn(period).length, daysIn(periodBefore(period)).length, periodBefore(period).end]).toEqual([28, 28, "2026-12-01"]);
    expect(weekdayOf(yearBefore(period).start)).toBe(weekdayOf(period.start));
  });
  test("times stay inside of a day", () => {
    expect([timeOfMinutes(-5), timeOfMinutes(65), timeOfMinutes(5000)]).toEqual(["00:00", "01:05", "23:59"]);
  });
});

describe("orders", () => {
  test("know what comes next", () => {
    const collected = order({ status: "packed", delivery: { ...order().delivery, method: "collect" } });
    expect([nextStatus(order()), nextStatus(order({ status: "packed" })), nextStatus(collected), nextStatus(order({ status: "delivered" }))]).toEqual(["packed", "sent", "delivered", null]);
    expect([canBecome(collected, "sent"), canBecome(order({ status: "delivered" }), "cancelled"), canBecome(order(), "new")]).toEqual([false, false, false]);
  });
  test("are late only while they are open", () => {
    expect([isLate(order(), "2026-12-29"), isLate(order(), "2026-12-30"), isLate(order({ status: "delivered" }), "2026-12-30")]).toEqual([false, true, false]);
  });
  test("write down what happened", () => {
    const packed = withStatus(order(), "packed", "2026-12-29T08:00");
    const moved = withDelivery(packed, { day: "2026-12-30", from: "11:00", to: "13:00" }, "2026-12-29T09:00");
    expect(moved.events.map((event) => event.type)).toEqual(["status", "status", "moved"]);
    expect(withDelivery(packed, { day: "2026-12-29", from: "13:00", to: "15:00" }, "2026-12-29T09:00").events).toHaveLength(2);
  });
  test("cost the goods and the delivery", () => expect(orderTotal(order())).toBe(1600));
  test("a note has one line and no empty ends", () => expect([cleanNote("  call \n first "), cleanNote("  ")]).toEqual(["call first", null]));
});

describe("codes on slips", () => {
  test.each([
    ["https://shop.example/two-shops/order?number=H-9884", "H-9884"], ["l-2301", "L-2301"], ["https://evil.example/?number=H-9884&x=1", "H-9884"],
    ["https://shop.example/order?number=H-9884x", null], ["javascript:alert(1)", null], ["H-1", null],
  ])("%s", (text, number) => expect(orderNumberFrom(text)).toBe(number));
});

describe("products", () => {
  test("prices are read as people write them", () => {
    expect(["12.50", "12,5", "£ 7", "0", "1.234", "abc", ""].map(penceFrom)).toEqual([1250, 1250, 700, 0, null, null, null]);
  });
  test("say when to order more", () => {
    expect([stockLevel({ stock: 0, reorderAt: 5 }), stockLevel({ stock: 5, reorderAt: 5 }), stockLevel({ stock: 6, reorderAt: 5 })]).toEqual(["none", "low", "enough"]);
    expect([daysLeft(10, 7), daysLeft(10, 0), validStock(-3), validStock(NaN), validStock(1e9)]).toEqual([10, null, 0, 0, 9999]);
  });
  test("a category holds what is below it", () => {
    const categories = [{ id: "beans", name: "Beans", children: [{ id: "single", name: "Single" }, { id: "blends", name: "Blends" }] }, { id: "cups", name: "Cups" }];
    expect([[...idsBelow(categories, "beans")], [...idsBelow(categories, "nothing")]]).toEqual([["beans", "single", "blends"], []]);
    expect(placesIn(categories).map((place) => [place.id, ...place.above])).toEqual([["single", "Beans"], ["blends", "Beans"], ["cups"]]);
  });
});

describe("sales", () => {
  test("leave out what was cancelled, and the fee", () => {
    const days = salesByDay([order(), order({ number: "H-5001", status: "cancelled" })]);
    expect(days.get("2026-12-28")).toEqual({ day: "2026-12-28", amount: 1250, orders: 1 });
  });
  test("come in steps that fit the period", () => {
    const year = { start: "2026-01-01", end: "2026-12-29" } as const;
    const steps = salesInSteps(salesByDay([order()]), year, stepSizeFor(year));
    expect([steps.length, steps[11].amount, steps[0].end]).toEqual([12, 1250, "2026-01-31"]);
    expect([stepSizeFor({ start: "2026-12-02", end: "2026-12-29" }), stepSizeFor({ start: "2026-10-01", end: "2026-12-29" })]).toEqual(["day", "week"]);
  });
  test("of today are compared with the same weekday until the same minute", () => {
    const before = [1, 2, 3, 4, 5, 6, 7, 8].map((week) => order({ number: `H-${4000 + week}`, placedAt: `${addDays("2026-12-29", -7 * week)}T10:30` }));
    const evening = order({ number: "H-4100", placedAt: "2026-12-22T20:00" });
    const sales = salesOfToday([...before, evening, order({ placedAt: "2026-12-29T09:15" })], "2026-12-29T11:05");
    expect([sales.amount, sales.orders, sales.usualByNow, sales.soFar.length]).toEqual([1250, 1, 1250, 12]);
    expect(sales.usual[23]).toBeGreaterThan(sales.usualByNow);
  });
  test("by product, the best first", () => {
    expect(salesByProduct([order()], { start: "2026-12-28", end: "2026-12-28" }).map((p) => [p.name, p.amount])).toEqual([["A", 1000], ["B", 250]]);
    expect([changeFrom(112, 100)?.toFixed(2), changeFrom(5, 0)]).toEqual(["0.12", null]);
  });
});

test("the work of today is sorted by what goes wrong first", () => {
  const late = order({ number: "H-1", delivery: { ...order().delivery, day: "2026-12-27" } });
  const tomorrow = order({ number: "H-2", delivery: { ...order().delivery, day: "2026-12-30" } });
  const packed = order({ number: "H-3", status: "packed" });
  const work = workOf([tomorrow, packed, order(), late], "2026-12-29T08:00");
  expect(Object.values(work).map((orders: readonly Order[]) => orders.map((o) => o.number))).toEqual([["H-1"], ["H-5000"], ["H-3"], ["H-2"]]);
});
test("what runs out first comes first, with what is promised", () => {
  const low = lowStock([product(), product({ id: "b", name: "B", stock: 1 }), product({ id: "c", stock: 0, isOnSale: false }), product({ id: "d", stock: 50 })], [order()], new Map([["a", 7], ["b", 7]]));
  expect(low.map(({ product: { id }, days, promised }) => [id, days, promised])).toEqual([["b", 1, 1], ["a", 3, 2]]);
});
test("searching ignores accents and the order of words", () => {
  expect([fits("Zoltán Kovács", ["kovacs", "zoltan"]), findEverywhere("5000", [order()], []).orders.length, findEverywhere("  ", [order()], []).orders.length]).toEqual([true, 1, 0]);
});
test("settings from somewhere else are not trusted", () => {
  expect(readSettings({ shop: "bakery", density: "compact", textSize: "large" })).toEqual({ ...DEFAULT_SETTINGS, density: "compact" });
  expect(readSettings("nonsense")).toEqual(DEFAULT_SETTINGS);
});
test("names below a chart never touch, and the last one always stays", () => {
  const marks = [7, 14, 21, 28].map((day) => ({ index: day - 1, text: `${day} Dec` }));
  expect([fittingMarks(marks, 28, 900, 16).length, fittingMarks(marks, 28, 230, 24).map((mark) => mark.index), fittingMarks(marks, 28, 0, 16).length]).toEqual([4, [6, 27], 1]);
});
