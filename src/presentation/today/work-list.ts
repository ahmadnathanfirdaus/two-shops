import { Alignment, Column, Icon, Link, Modifier, Row, keepFocusInside, key } from "compose-typescript";
import { BulletList, Button, Card, Colors, HorizontalDivider, LinkButton, Text, Typography } from "compose-typescript/ui";
import { dayOf, type DateTime } from "../../domain/calendar.ts";
import { itemCount, nextStatus, type Order } from "../../domain/order.ts";
import type { TodayWork } from "../../domain/today.ts";
import { orderHref, slipsHref } from "../layout/places.ts";
import { METHOD_NAMES, STATUS_ACTIONS } from "../orders/order-status.ts";
import { count, dayInText, span } from "../shared/format.ts";
import { Icons, type IconName } from "../shared/icons.ts";

const SHOWN = 4;

interface Group {
  id: string;
  title: string;
  icon: IconName;
  orders: readonly Order[];
  /** The orders, in the view that shows all of these. */
  href: string;
  isUrgent?: boolean;
}
const groupsOf = ({ late, toPack, toHandOver, tomorrow }: TodayWork): Group[] => [
  { id: "late", title: "Late", icon: "warning" as const, orders: late, href: "/orders?view=late", isUrgent: true },
  { id: "pack", title: "Pack for today", icon: "box" as const, orders: toPack, href: "/orders?view=pack" },
  { id: "send", title: "Hand over today", icon: "deliveries" as const, orders: toHandOver, href: "/orders?view=packed" },
  { id: "tomorrow", title: "Pack for tomorrow", icon: "box" as const, orders: tomorrow, href: "/orders?view=pack" },
].filter((group) => group.orders.length);

const WorkRow = ({ order, now, onAdvance }: { order: Order; now: DateTime; onAdvance: (orders: readonly Order[]) => void }): void => {
  const next = nextStatus(order);
  const { method, day, from, to } = order.delivery;
  const today = dayOf(now);
  Row({ as: "li", wrap: true, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, vertical: 8 }).css({ gap: "4px 12px" }) }, () => {
    Column({ modifier: Modifier.weight(1).css({ "min-width": "8.5rem" }) }, () => {
      Row({ wrap: true, modifier: Modifier.css({ "column-gap": "8px", "align-items": "baseline" }) }, () => {
        Link({ href: orderHref(order.number) }, () => Text(order.number, { fontWeight: 600 }));
        Text(order.customer.name);
      });
      Text(`${METHOD_NAMES[method]}, ${day === today ? "" : `${dayInText(day, today)} `}${span(from, to)}, ${count(itemCount(order), "item")}`, { style: Typography.bodySmall, color: Colors.muted });
    });
    if (next) {
      Button({ variant: "outlined", size: "small", onClick: () => onAdvance([order]), modifier: Modifier.semantics(`${STATUS_ACTIONS[next]}: ${order.number}`) }, () => Text(STATUS_ACTIONS[next]));
    }
  });
};

/** What to do, in the order in which it goes wrong. */
export const WorkList = ({ work, now, onAdvance }: { work: TodayWork; now: DateTime; onAdvance: (orders: readonly Order[]) => void }): void => {
  Column({ modifier: Modifier.fillMaxWidth().then(keepFocusInside()).css({ gap: "12px" }), horizontalAlignment: "stretch" }, () => {
    for (const { id, title, icon, orders, href, isUrgent } of groupsOf(work)) {
      key(id, () => Card({ as: "section", contentPadding: { vertical: 6 }, horizontalAlignment: "stretch", modifier: Modifier.semantics(title) }, () => {
        Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.padding({ left: 16, right: 8, vertical: 4 }).css({ gap: "4px 8px" }) }, () => {
          Icon(Icons[icon], { size: 20, modifier: Modifier.color(isUrgent ? Colors.error : Colors.muted) });
          Text(`${title}, ${orders.length}`, { as: "h3", style: Typography.titleSmall, color: isUrgent ? Colors.error : undefined, modifier: Modifier.weight(1) });
          if (id === "pack" || id === "tomorrow") {
            LinkButton({ href: slipsHref(orders.map((order) => order.number)), variant: "text", size: "small", leadingIcon: () => Icon(Icons.print, { size: 18 }) }, () => Text(`Print ${count(orders.length, "slip")}`));
          }
        });
        BulletList({ marker: "none", gap: 0, modifier: Modifier.fillMaxWidth().padding(0) }, () => {
          for (const order of orders.slice(0, SHOWN)) {
            key(order.number, () => {
              WorkRow({ order, now, onAdvance });
            });
          }
        });
        if (orders.length > SHOWN) {
          HorizontalDivider();
          LinkButton({ href, variant: "text", size: "small", modifier: Modifier.margin({ horizontal: 4, top: 4 }).align("flex-start") }, () => Text(`${orders.length - SHOWN} more in Orders`));
        }
      }));
    }
  });
};
