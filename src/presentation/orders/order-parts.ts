import { Alignment, Arrangement, Column, Icon, Link, Modifier, Row, key } from "compose-typescript";
import { Avatar, Colors, Table, Text, Timeline, Typography, type TimelineItem } from "compose-typescript/ui";
import type { Day } from "../../domain/calendar.ts";
import { goodsTotal, orderTotal, type Order, type OrderEvent, type OrderLine } from "../../domain/order.ts";
import { productHref } from "../layout/places.ts";
import { dayInText, moment, money, number, span } from "../shared/format.ts";
import { Icons, type IconName } from "../shared/icons.ts";
import { METHOD_NAMES, STATUS_ICONS } from "./order-status.ts";

const ItemsFooter = (order: Order): void => {
  const lines: [string, string, boolean][] = [["Goods", money(goodsTotal(order)), false], ["Delivery", order.delivery.fee ? money(order.delivery.fee) : "Free", false], ["Total", money(orderTotal(order)), true]];
  Column({ as: "dl", modifier: Modifier.fillMaxWidth().margin(0).padding({ horizontal: 12, top: 10 }), verticalArrangement: Arrangement.spacedBy(2), horizontalAlignment: "stretch" }, () => {
    for (const [name, amount, isTotal] of lines) {
      key(name, () => Row({ horizontalArrangement: Arrangement.SpaceBetween }, () => {
        const weight = isTotal ? 700 : 400;
        Text(name, { as: "dt", fontWeight: weight, color: isTotal ? undefined : Colors.muted });
        Text(amount, { as: "dd", fontWeight: weight, modifier: Modifier.margin(0).css({ "font-variant-numeric": "tabular-nums" }) });
      }));
    }
  });
};
/** What is in the box, and what it costs. */
export const OrderItems = (order: Order): void => {
  Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" }, () => {
    Table<OrderLine>({
      caption: `Items of ${order.number}`, rows: [...order.lines], rowKey: (line) => line.productId, parts: { caption: Modifier.css({ display: "none" }) },
      columns: [
        { header: "Item", cell: (line) => Link({ href: productHref(line.productId) }, () => Text(line.name)) },
        { header: "Pieces", align: "end", cell: (line) => number(line.quantity) },
        { header: "Each", align: "end", cell: (line) => money(line.price) },
        { header: "Sum", align: "end", cell: (line) => money(line.price * line.quantity) },
      ],
    });
    ItemsFooter(order);
  });
};

const Detail = (icon: IconName, text: string, href?: string): void => {
  Row({ verticalAlignment: Alignment.CenterVertically, modifier: Modifier.css({ gap: "10px", "min-width": "0" }) }, () => {
    Icon(Icons[icon], { size: 18, modifier: Modifier.color(Colors.muted).css({ "flex-shrink": "0" }) });
    if (href) Link({ href, modifier: Modifier.css({ "overflow-wrap": "anywhere" }) }, () => Text(text));
    else Text(text);
  });
};
export const CustomerBlock = ({ customer }: Order): void => {
  if (customer.id === "walk-in") {
    Text("Bought at the counter. Nobody asks for a name there.", { as: "p", color: Colors.muted });
    return;
  }
  Column({ verticalArrangement: Arrangement.spacedBy(10) }, () => {
    Row({ verticalAlignment: Alignment.CenterVertically, modifier: Modifier.css({ gap: "12px" }) }, () => {
      Avatar({ name: customer.name, decorative: true });
      Column(() => {
        Text(customer.name, { style: Typography.titleSmall });
        Text(`${customer.address}, ${customer.town}`, { style: Typography.bodySmall, color: Colors.muted });
      });
    });
    Detail("phone", customer.phone, `tel:${customer.phone.replace(/\s/g, "")}`);
    Detail("mail", customer.email, `mailto:${customer.email}`);
  });
};
export const deliveryText = ({ delivery: { method, day, from, to } }: Order, today: Day): string =>
  method === "collect" ? `Collected at the shop, ${dayInText(day, today)}, ${span(from, to)}` : `${METHOD_NAMES[method]}, ${dayInText(day, today)}, ${span(from, to)}`;

const EVENT_TITLES = { new: "Ordered", packed: "Packed", sent: "Sent out", delivered: "Delivered", cancelled: "Cancelled" } as const;
const itemOf = (event: OrderEvent, index: number, today: Day): TimelineItem => {
  const base = { id: String(index), time: moment(event.at, today), dateTime: event.at };
  if (event.type === "note") return { ...base, title: "Note", icon: () => Icon(Icons.note, { size: 16 }), content: () => Text(event.text, { as: "p" }) };
  if (event.type === "moved") return { ...base, title: `Delivery moved from ${dayInText(event.from, today)} to ${dayInText(event.to, today)}`, icon: () => Icon(Icons.calendar, { size: 16 }) };
  return {
    ...base, title: EVENT_TITLES[event.status], icon: () => Icon(Icons[STATUS_ICONS[event.status]], { size: 16 }),
    ...(event.status === "cancelled" && { color: Colors.error }),
  };
};
/** The latest first, because that is what somebody on the phone asks about. */
export const OrderHistory = ({ order, today }: { order: Order; today: Day }): void =>
  Timeline({ label: `History of ${order.number}`, items: order.events.map((event, i) => itemOf(event, i, today)).reverse() });
