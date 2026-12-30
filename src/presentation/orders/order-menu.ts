import { Modifier, Icon } from "compose-typescript";
import { Colors, HorizontalDivider, DropdownMenuItem, Text } from "compose-typescript/ui";
import { copyText } from "compose-typescript/device";
import { ORDER_STATUSES, canBecome, nextStatus, type Order, type OrderStatus } from "../../domain/order.ts";
import type { AppModel } from "../app-model.ts";
import { rememberNavigate } from "../layout/navigate.ts";
import { orderHref, slipsHref } from "../layout/places.ts";
import { Icons } from "../shared/icons.ts";
import { STATUS_ACTIONS, STATUS_ICONS } from "./order-status.ts";

export interface OrderMenuProps {
  order: Order;
  app: AppModel;
  onStatus: (orders: readonly Order[], status: OrderStatus) => void;
  onPeek?: (number: string) => void;
  /** A DropdownMenu stays open until it is told to close. A ContextMenuArea closes by itself. */
  onClose?: () => void;
}
/** What can be done with an order. The same for the right mouse button and for the button at the end of a row. */
export const OrderMenu = ({ order, app, onStatus, onPeek, onClose }: OrderMenuProps): void => {
  const then = (action: () => void) => (): void => {
    onClose?.();
    action();
  };
  const navigate = rememberNavigate();
  const next = nextStatus(order);
  const others = ORDER_STATUSES.filter((status) => status !== next && status !== "cancelled" && status !== "new" && canBecome(order, status));
  if (next) DropdownMenuItem({ leadingIcon: () => Icon(Icons[STATUS_ICONS[next]], { size: 20 }), onClick: then(() => onStatus([order], next)) }, () => Text(STATUS_ACTIONS[next]));
  for (const status of others) {
    DropdownMenuItem({ leadingIcon: () => Icon(Icons[STATUS_ICONS[status]], { size: 20 }), onClick: then(() => onStatus([order], status)) }, () => Text(STATUS_ACTIONS[status]));
  }
  if (next) HorizontalDivider({ modifier: Modifier.margin({ vertical: 8 }) });
  if (onPeek) DropdownMenuItem({ leadingIcon: () => Icon(Icons.note, { size: 20 }), onClick: then(() => onPeek(order.number)) }, () => Text("Quick look"));
  DropdownMenuItem({ leadingIcon: () => Icon(Icons.orders, { size: 20 }), onClick: then(() => navigate(orderHref(order.number))) }, () => Text("Open order"));
  DropdownMenuItem({ leadingIcon: () => Icon(Icons.print, { size: 20 }), onClick: then(() => navigate(slipsHref([order.number]))) }, () => Text("Print slip"));
  DropdownMenuItem({
    leadingIcon: () => Icon(Icons.copy, { size: 20 }), onClick: then(() => void copyText(order.number).then(() => app.messages.show(`${order.number} copied.`))),
  }, () => Text("Copy number"));
  if (canBecome(order, "cancelled")) {
    HorizontalDivider({ modifier: Modifier.margin({ vertical: 8 }) });
    DropdownMenuItem({ colors: { content: Colors.error, icon: Colors.error }, leadingIcon: () => Icon(Icons.close, { size: 20 }), onClick: then(() => onStatus([order], "cancelled")) }, () => Text(STATUS_ACTIONS.cancelled));
  }
};
