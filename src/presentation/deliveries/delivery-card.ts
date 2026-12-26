import { Alignment, Box, Column, Element, Icon, Link, Modifier, Row, dragAndDropSource, dragKind, mutableStateOf, remember, type DragAnnouncements } from "compose-typescript";
import { Colors, DropdownMenu, DropdownMenuItem, IconButton, Shapes, Text, Typography, raised } from "compose-typescript/ui";
import { addDays } from "../../domain/calendar.ts";
import { isOpen, type Order } from "../../domain/order.ts";
import { orderHref } from "../layout/places.ts";
import { STATUS_NAMES } from "../orders/order-status.ts";
import { dayInText, span } from "../shared/format.ts";
import { Icons } from "../shared/icons.ts";
import type { DeliveriesModel } from "./deliveries-model.ts";

export const DeliveryDrag = dragKind<Order>("delivery");
const announcements: DragAnnouncements = {
  instructions: "Press Space to pick up, arrow keys to choose a day, Space to drop, Escape to cancel. The button next to it moves it without dragging.",
  pickedUp: (label, days) => `Picked up ${label}. ${days} days to drop it.`,
  over: (label, day) => `${label} above ${day}`,
  dropped: (label, day) => `${label} now leaves ${day}`,
  cancelled: (label) => `${label} stays where it was`,
};

const MoveMenu = ({ order, model }: { order: Order; model: DeliveriesModel }): void => {
  const isShown = remember(() => mutableStateOf(false));
  const close = (): void => { isShown.value = false; };
  const next = [0, 1, 2].map((days) => addDays(model.today, days)).filter((day) => model.canMoveTo(order, day));
  Box(() => {
    IconButton({
      contentDescription: `Move ${order.number}`, size: "small", onClick: () => { isShown.value = true; }, modifier: Modifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isShown.value) }),
    }, () => Icon(Icons.more, { strokeWidth: 3, size: 20 }));
    DropdownMenu({ expanded: isShown.value, onDismissRequest: close, label: `Move ${order.number}`, align: "end" }, () => {
      for (const day of next) {
        // compose-ignore loop-without-key: the days change only when the menu is closed
        DropdownMenuItem({
          onClick: () => {
            close();
            model.moveToDay(order, day);
          },
        }, () => Text(`Move to ${dayInText(day, model.today)}`));
      }
      DropdownMenuItem({
        leadingIcon: () => Icon(Icons.calendar, { size: 20 }),
        onClick: () => {
          close();
          model.movingNumber.value = order.number;
        },
      }, () => Text("Another day or time…"));
    });
  });
};

/** One stop. It can be dragged as a whole, so it stands out like everything that can be moved. */
export const DeliveryCard = ({ order, model }: { order: Order; model: DeliveriesModel }): void => {
  const { delivery, customer, number } = order;
  const open = isOpen(order);
  const label = `${number}, ${customer.name}`;
  const place = delivery.method === "collect" ? "Collected here" : delivery.method === "courier" ? `Courier, ${customer.town}` : customer.town;
  const look = open
    ? raised({ shape: Shapes.small, height: 2 }).css({ cursor: "grab", "touch-action": "manipulation" }).then(dragAndDropSource({ kind: DeliveryDrag, data: order, label, announcements }))
    : Modifier.borderRadius(Shapes.small).border(1, Colors.outline);
  Element("li", {}, () => Row({ verticalAlignment: Alignment.Top, modifier: look.fillMaxWidth().padding({ left: 10, right: open ? 2 : 10, vertical: 6 }).semantics({ role: "group", label }).css({ gap: "2px", "min-width": "0" }) }, () => {
    Column({ modifier: Modifier.weight(1).css({ "min-width": "0" }) }, () => {
      Text(open ? span(delivery.from, delivery.to) : STATUS_NAMES[order.status], { style: Typography.labelSmall, color: open && model.isPast(order) ? Colors.error : Colors.muted });
      Text(customer.name, { fontWeight: open ? 600 : 400, style: Typography.bodySmall, color: open ? undefined : Colors.muted, modifier: Modifier.css({ "overflow-wrap": "anywhere" }) });
      Text(place, { style: Typography.bodySmall, color: Colors.muted });
      Link({ href: orderHref(number), modifier: Modifier.css({ "font-size": "0.8125rem" }) }, () => Text(number));
    });
    if (open) MoveMenu({ order, model });
  }));
};
