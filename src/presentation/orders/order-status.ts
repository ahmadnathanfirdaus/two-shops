import { Icon, Modifier } from "compose-typescript";
import { AssistChip, Colors, Typography } from "compose-typescript/ui";
import type { Day } from "../../domain/calendar.ts";
import { isLate, type Channel, type DeliveryMethod, type Order, type OrderStatus } from "../../domain/order.ts";
import { Icons, type IconName } from "../shared/icons.ts";

export const STATUS_NAMES: Readonly<Record<OrderStatus, string>> = { new: "To pack", packed: "Packed", sent: "On its way", delivered: "Delivered", cancelled: "Cancelled" };
/** What a button says that brings an order there. */
export const STATUS_ACTIONS: Readonly<Record<OrderStatus, string>> = { new: "Put back to pack", packed: "Mark as packed", sent: "Send out", delivered: "Mark as delivered", cancelled: "Cancel order" };
/** After "3 orders are now". */
export const STATUS_RESULTS: Readonly<Record<OrderStatus, string>> = { new: "to be packed", packed: "packed", sent: "on their way", delivered: "delivered", cancelled: "cancelled" };
export const STATUS_ICONS: Readonly<Record<OrderStatus, IconName>> = { new: "box", packed: "check", sent: "deliveries", delivered: "check", cancelled: "close" };
export const METHOD_NAMES: Readonly<Record<DeliveryMethod, string>> = { van: "Van", courier: "Courier", collect: "Collected" };
export const CHANNEL_NAMES: Readonly<Record<Channel, string>> = { web: "Website", phone: "Phone", counter: "Counter" };

/** The more there is left to do, the more it stands out. What is over is quiet. */
const LOOKS: Readonly<Record<OrderStatus | "late", { container: string; content: string }>> = {
  late: { container: Colors.errorContainer, content: Colors.onErrorContainer },
  new: { container: Colors.warningContainer, content: Colors.onWarningContainer },
  packed: { container: Colors.primaryContainer, content: Colors.onPrimaryContainer },
  sent: { container: Colors.surfaceVariant, content: Colors.onSurface },
  delivered: { container: "transparent", content: Colors.muted },
  cancelled: { container: "transparent", content: Colors.muted },
};

/** Where an order is, in words, with a sign and a color next to them. */
export const StatusMark = (order: Pick<Order, "status" | "delivery">, today: Day): void => {
  const late = isLate(order as Order, today);
  const { container, content } = LOOKS[late ? "late" : order.status];
  const isQuiet = container === "transparent";
  AssistChip({
    label: late ? `Late, ${STATUS_NAMES[order.status].toLowerCase()}` : STATUS_NAMES[order.status],
    leadingIcon: () => Icon(Icons[late ? "warning" : STATUS_ICONS[order.status]], { size: 16 }),
    colors: { container, content, border: "transparent" }, textStyle: Typography.labelSmall, contentPadding: { horizontal: isQuiet ? 0 : 8 },
    modifier: Modifier.css({ "min-height": "26px", height: "auto" }),
  });
};
