import { Box, Icon, Link, Modifier, mutableStateOf, remember, type DataColumn } from "compose-typescript";
import { Colors, DropdownMenu, IconButton, RichText, Text } from "compose-typescript/ui";
import { addDays, dayOf, isInPeriod, timeOf, type Day, type Period } from "../../domain/calendar.ts";
import { CHANNELS, DELIVERY_METHODS, ORDER_STATUSES, isLate, itemCount, orderTotal, type Order } from "../../domain/order.ts";
import { orderHref } from "../layout/places.ts";
import { dayNear, money, number, span, time } from "../shared/format.ts";
import { Icons } from "../shared/icons.ts";
import { PeriodButton } from "../shared/period-button.ts";
import { OrderMenu, type OrderMenuProps } from "./order-menu.ts";
import { CHANNEL_NAMES, METHOD_NAMES, STATUS_NAMES, StatusMark } from "./order-status.ts";

/** The table compares what a column shows, so the names are the values too. */
const choices = <T extends string>(values: readonly T[], names: Readonly<Record<T, string>>): { type: "choice"; options: { value: string; label: string }[] } =>
  ({ type: "choice", options: values.map((value) => ({ value: names[value], label: names[value] })) });

const MoreButton = (props: OrderMenuProps): void => {
  const isOpen = remember(() => mutableStateOf(false));
  const close = (): void => { isOpen.value = false; };
  Box(() => {
    IconButton({
      contentDescription: `More for ${props.order.number}`, size: "small", onClick: () => { isOpen.value = true; },
      modifier: Modifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }),
    }, () => Icon(Icons.more, { strokeWidth: 3 }));
    DropdownMenu({ expanded: isOpen.value, onDismissRequest: close, label: `Order ${props.order.number}`, align: "end" }, () => OrderMenu({ ...props, onClose: close }));
  });
};

/** In one element: on a phone, where a row is a card, every element of a cell would take a place of its own. */
const TwoTexts = (text: string, quieter: string): void => {
  RichText(() => {
    Text(`${text} `);
    Text(quieter, { modifier: Modifier.color(Colors.muted).css({ "white-space": "nowrap" }) });
  });
};

/** Days that somebody can choose for a column. */
const dayFilter = (dayFor: (order: Order) => Day, label: string, today: Day, presets: Parameters<typeof PeriodButton>[0]["presets"]): DataColumn<Order>["filter"] => ({
  type: "custom",
  matches: (order, value) => isInPeriod(dayFor(order), value as Period),
  content: (value, onChange) => {
    PeriodButton({ label, value: (value as Period | undefined) ?? null, onChange: (period) => onChange(period ?? undefined), clearable: true, align: "start", presets, max: addDays(today, 60) });
  },
});

/** Widths for text of the usual size. See scaledColumns(). */
export const orderColumns = (today: Day, menu: Omit<OrderMenuProps, "order">): DataColumn<Order>[] => [
  {
    id: "number", header: "Order", value: (o) => o.number, width: 134, pin: "start", hideable: false, movable: false, descendingFirst: true,
    cell: (o) => Link({ href: orderHref(o.number) }, () => Text(o.number, { fontWeight: 600 })), interactive: true,
  },
  { id: "customer", header: "Customer", value: (o) => o.customer.name, minWidth: 160 },
  {
    id: "status", header: "Status", value: (o) => STATUS_NAMES[o.status], width: 162, groupable: true,
    compare: (a, b) => ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status),
    filter: choices(ORDER_STATUSES, STATUS_NAMES),
    cell: (o) => Box(() => StatusMark(o, today)),
  },
  {
    id: "delivery", header: "Leaves", value: (o) => `${o.delivery.day} ${o.delivery.from}`, minWidth: 172, searchable: false,
    filter: dayFilter((o) => o.delivery.day, "Leaves", today, [
      { label: "Today", rangeOf: (day) => ({ start: day, end: day }) },
      { label: "Next 7 days", rangeOf: (day) => ({ start: day, end: addDays(day, 6) }) },
    ]),
    cell: (o) => TwoTexts(dayNear(o.delivery.day, today), o.channel === "counter" ? "" : span(o.delivery.from, o.delivery.to)),
  },
  { id: "method", header: "By", value: (o) => METHOD_NAMES[o.delivery.method], width: 114, groupable: true, filter: choices(DELIVERY_METHODS, METHOD_NAMES) },
  { id: "items", header: "Items", value: itemCount, width: 124, align: "end", initiallyHidden: true, searchable: false, descendingFirst: true, cell: (o) => number(itemCount(o)) },
  {
    id: "total", header: "Total", value: (o) => orderTotal(o) / 100, width: 120, align: "end", searchable: false, descendingFirst: true, filter: { type: "range" },
    cell: (o) => money(orderTotal(o)), footer: (rows) => money(rows.reduce((sum, o) => sum + (o.status === "cancelled" ? 0 : orderTotal(o)), 0)),
  },
  {
    id: "placed", header: "Placed", value: (o) => o.placedAt.replace("T", " "), minWidth: 170, initiallyHidden: true, searchable: false, descendingFirst: true,
    filter: dayFilter((o) => dayOf(o.placedAt), "Placed", today, [
      { label: "Today", rangeOf: (day) => ({ start: day, end: day }) },
      { label: "Last 7 days", rangeOf: (day) => ({ start: addDays(day, -6), end: day }) },
      { label: "Last 30 days", rangeOf: (day) => ({ start: addDays(day, -29), end: day }) },
    ]),
    cell: (o) => TwoTexts(dayNear(dayOf(o.placedAt), today), time(timeOf(o.placedAt))),
  },
  { id: "town", header: "Town", value: (o) => o.customer.town, minWidth: 120, initiallyHidden: true, groupable: true },
  { id: "channel", header: "Came by", value: (o) => CHANNEL_NAMES[o.channel], width: 140, initiallyHidden: true, groupable: true, filter: choices(CHANNELS, CHANNEL_NAMES) },
  { id: "late", header: "Late", value: (o) => isLate(o, today), width: 124, initiallyHidden: true, searchable: false, filter: { type: "boolean", yes: "Only late ones", no: "Without late ones" }, cell: (o) => (isLate(o, today) ? "Late" : "") },
  { id: "more", header: "More", headerContent: () => {}, width: 60, align: "center", interactive: true, movable: false, hideable: false, resizable: false, cell: (o) => MoreButton({ ...menu, order: o }) },
];
