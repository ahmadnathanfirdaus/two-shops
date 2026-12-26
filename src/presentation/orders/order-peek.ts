import { Alignment, Arrangement, Column, Icon, Modifier, Row } from "compose-typescript";
import { Button, Colors, Drawer, IconButton, LinkButton, Text, Typography } from "compose-typescript/ui";
import type { Day } from "../../domain/calendar.ts";
import { nextStatus, type Order, type OrderStatus } from "../../domain/order.ts";
import { orderHref } from "../layout/places.ts";
import { Icons } from "../shared/icons.ts";
import { CustomerBlock, OrderHistory, OrderItems, deliveryText } from "./order-parts.ts";
import { STATUS_ACTIONS, StatusMark } from "./order-status.ts";

export interface OrderPeekProps {
  /** null while nothing is looked at. */
  order: Order | null;
  today: Day;
  onStatus: (orders: readonly Order[], status: OrderStatus) => void;
  onClose: () => void;
}
/** One order at the side, without leaving the table. */
export const OrderPeek = ({ order, today, onStatus, onClose }: OrderPeekProps): void => {
  Drawer({ open: order !== null, onDismissRequest: onClose, label: order ? `Order ${order.number}` : "Order", modifier: Modifier.width("min(480px, 100vw)") }, () => {
    if (!order) return;
    const next = nextStatus(order);
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(20), horizontalAlignment: "stretch" }, () => {
      Row({ verticalAlignment: Alignment.CenterVertically, modifier: Modifier.css({ gap: "12px" }) }, () => {
        Text(order.number, { as: "h2", style: Typography.headlineSmall });
        StatusMark(order, today);
        Row({ modifier: Modifier.margin({ left: "auto" }) }, () => IconButton({ contentDescription: "Close", onClick: onClose }, () => Icon(Icons.close)));
      });
      Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
        if (next) Button({ onClick: () => onStatus([order], next) }, () => Text(STATUS_ACTIONS[next]));
        LinkButton({ href: orderHref(order.number), variant: "outlined" }, () => Text("Open order"));
      });
      Text(deliveryText(order, today), { as: "p", color: Colors.muted });
      OrderItems(order);
      CustomerBlock(order);
      OrderHistory({ order, today });
    });
  });
};
