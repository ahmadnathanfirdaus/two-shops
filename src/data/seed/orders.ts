import { addDays, at, dayOf, daysFrom, hourOf, minutesOf, timeOf, timeOfMinutes, weekdayOf, type DateTime, type Day } from "../../domain/calendar.ts";
import type { Channel, Customer, Delivery, Order, OrderEvent, OrderLine, OrderStatus } from "../../domain/order.ts";
import { SHOPS, type ShopId } from "../../domain/shop.ts";
import { CATALOGUE, type CatalogueItem } from "./catalogue.ts";
import { isNear, makeCustomers, walkIn } from "./customers.ts";
import { randomFrom, type Random } from "./random.ts";

/** Orders on an average day, and how that changes from Monday to Sunday and from January to December. */
const TRADE: Readonly<Record<ShopId, { perDay: number; week: readonly number[]; year: readonly number[]; growth: number; first: number }>> = {
  coffee: { perDay: 6.6, week: [0.9, 0.85, 0.9, 1, 1.2, 1.45, 0.7], year: [0.95, 0.95, 1, 0.98, 0.95, 0.9, 0.85, 0.82, 0.95, 1.05, 1.25, 1.55], growth: 0.18, first: 4100 },
  plants: { perDay: 4.8, week: [0.5, 0.65, 0.8, 0.85, 1.1, 1.75, 1.35], year: [0.5, 0.6, 1.05, 1.6, 1.75, 1.35, 0.95, 0.85, 1, 0.9, 0.65, 0.75], growth: 0.1, first: 2300 },
};
/** When people buy, by hour. The counter is open from 8 to 18, and the website always. */
const HOURS = { counter: [0, 0, 0, 0, 0, 0, 0, 0, 7, 9, 10, 10, 9, 7, 7, 8, 7, 5], web: [1, 0.5, 0.3, 0.2, 0.2, 0.4, 1, 3, 5, 6, 6, 6, 6, 5, 5, 5, 5, 6, 7, 8, 9, 8, 5, 3] };
const WINDOWS = [["09:00", "11:00"], ["11:00", "13:00"], ["13:00", "15:00"], ["15:00", "17:00"]] as const;
const DAYS_AHEAD = { van: 2, courier: 3, collect: 1 };
const NOTES = ["Please leave it with the neighbours at number 9.", "It is a present. No invoice in the box, please.", "The bell does not work. Knock, or call.", "Please ground for a paper filter.", "I am home after 13:00.", "Second attempt, the last box got wet."];

const monthPart = (day: Day): number => Number(day.slice(5, 7)) - 1;
const ordersOn = (shop: ShopId, day: Day, daysIn: number, random: Random): number => {
  const { perDay, week, year, growth } = TRADE[shop];
  const expected = perDay * week[weekdayOf(day) - 1] * year[monthPart(day)] * (1 + (growth * daysIn) / 365);
  // Busy and quiet days, but never far from what is expected.
  return Math.max(0, Math.round(expected * (0.65 + random.next() * 0.7)));
};

const linesOf = (items: readonly CatalogueItem[], channel: Channel, isCompany: boolean, random: Random): OrderLine[] => {
  const count = random.weighted([1, 2, 3, 4], (n) => (channel === "counter" ? [7, 3, 1, 0] : [4, 4, 2, 1])[n - 1]);
  const chosen = new Set<CatalogueItem>();
  while (chosen.size < count) chosen.add(random.weighted(items, (i) => i.weight));
  return [...chosen].map(({ sku, name, price }) => ({
    productId: sku.toLowerCase(), name, price, quantity: price > 5000 ? 1 : isCompany ? random.between(2, 8) : random.weighted([1, 2, 3], (n) => [8, 3, 1][n - 1]),
  }));
};

const deliveryOf = (placedAt: DateTime, customer: Customer, channel: Channel, goods: number, random: Random): Delivery => {
  const day = dayOf(placedAt);
  if (channel === "counter") return { method: "collect", day, from: timeOf(placedAt), to: timeOf(placedAt), fee: 0 };
  const method = random.chance(0.16) ? "collect" : isNear(customer.town) ? "van" : "courier";
  // What comes in after two in the afternoon leaves a day later.
  let leaves = addDays(day, random.between(1, DAYS_AHEAD[method]) + (hourOf(placedAt) >= 14 ? 1 : 0));
  if (method !== "collect" && weekdayOf(leaves) === 7) leaves = addDays(leaves, 1);
  const [from, to] = method === "collect" ? (["10:00", "18:00"] as const) : method === "courier" ? (["15:00", "17:00"] as const) : random.pick(WINDOWS);
  return { method, day: leaves, from, to, fee: method === "collect" || goods >= 5000 ? 0 : method === "van" ? 350 : 595 };
};

/** What has happened to an order until now. Anything else would have a shop that did nothing for two years. */
const historyOf = (placedAt: DateTime, delivery: Delivery, channel: Channel, now: DateTime, random: Random): { status: OrderStatus; events: OrderEvent[] } => {
  const events: OrderEvent[] = [{ type: "status", at: placedAt, status: "new" }];
  const add = (moment: DateTime, status: OrderStatus): boolean => {
    if (moment > now) return false;
    events.push({ type: "status", at: moment, status });
    return true;
  };
  const roll = random.next();
  // Most orders are packed an hour or two before they leave, and some on the afternoon before.
  const packedAt = at(delivery.day, timeOfMinutes(Math.max(7 * 60 + 40, minutesOf(delivery.from) - random.between(50, 130))));
  const early = at(addDays(delivery.day, -1), timeOfMinutes(random.between(14 * 60, 17 * 60)));
  const spread = random.between(5, 100);
  if (channel === "counter") add(placedAt, "delivered");
  else if (roll < 0.025) add(at(dayOf(placedAt), timeOfMinutes(minutesOf(timeOf(placedAt)) + spread)), "cancelled");
  // Something went wrong with a few of the last days, or there would be nothing to do.
  else if (roll < 0.17 && daysFrom(delivery.day, dayOf(now)) < 4) {
    if (roll < 0.09) add(early > placedAt ? early : packedAt, "packed");
  } else {
    const packed = roll > 0.65 && early > placedAt ? early : packedAt > placedAt ? packedAt : placedAt;
    if (add(packed, "packed")) {
      const from = minutesOf(delivery.from);
      const isCollected = delivery.method === "collect";
      if (isCollected || add(at(delivery.day, timeOfMinutes(Math.max(from - 45, minutesOf(timeOf(packedAt)) + 10))), "sent")) {
        add(at(delivery.day, timeOfMinutes(from + spread + (isCollected ? spread : 0))), "delivered");
      }
    }
  }
  const last = events[events.length - 1];
  return { events, status: last.type === "status" ? last.status : "new" };
};

/**
 * All orders of a shop from its first day until now. Every day has numbers of its own, so the past stays the same while new
 * days are added, and the shop goes on when somebody comes back a week later.
 */
export const makeOrders = (shop: ShopId, start: Day, now: DateTime): Order[] => {
  const items = CATALOGUE[shop];
  const customers = makeCustomers(shop);
  const { prefix } = SHOPS[shop];
  const orders: Order[] = [];
  let next = TRADE[shop].first;
  for (let day = start, i = 0; day <= dayOf(now); day = addDays(day, 1), i++) {
    const random = randomFrom(`${shop} ${day}`);
    const channels = Array.from({ length: ordersOn(shop, day, i, random) }, () => random.weighted<Channel>(["web", "phone", "counter"], (c) => ({ web: 6, phone: 1, counter: 4 })[c]));
    const placed = channels.map((channel) => {
      const hours = HOURS[channel === "web" ? "web" : "counter"];
      const hour = random.weighted(hours.map((_, h) => h), (h) => hours[h]);
      return { channel, at: at(day, timeOfMinutes(hour * 60 + random.between(0, 59))) };
    }).sort((a, b) => a.at.localeCompare(b.at));
    for (const { channel, at: placedAt } of placed) {
      // The numbers are drawn for the whole day, also for what has not happened yet, so nothing changes later.
      const number = `${prefix}-${next++}`;
      const own = randomFrom(number);
      const customer = channel === "counter" ? walkIn() : own.weighted(customers, (c) => 1 + (Number(c.id.slice(1)) % 7));
      const lines = linesOf(items, channel, Number(customer.id.slice(1)) > customers.length - 10, own);
      const delivery = deliveryOf(placedAt, customer, channel, lines.reduce((sum, l) => sum + l.price * l.quantity, 0), own);
      if (placedAt > now) continue;
      const { status, events } = historyOf(placedAt, delivery, channel, now, own);
      if (channel === "web" && own.chance(0.08)) events.splice(1, 0, { type: "note", at: placedAt, text: `From the customer: ${own.pick(shop === "coffee" ? NOTES : NOTES.filter((n) => !n.includes("filter")))}` });
      orders.push({ number, shop, placedAt, channel, customer, lines, delivery, status, events });
    }
  }
  return orders;
};
