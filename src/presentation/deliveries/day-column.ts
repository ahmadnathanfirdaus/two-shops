import { Column, DropTargetState, Modifier, Row, dragAndDropTarget, key, mutableStateOf, remember, rememberSaveable } from "compose-typescript";
import { Button, Colors, LinearProgressIndicator, Shapes, Text, Typography } from "compose-typescript/ui";
import { SHOPS } from "../../domain/shop.ts";
import { count, dayFull, dayNear, dayShort } from "../shared/format.ts";
import type { DeliveriesModel, PlannedDay } from "./deliveries-model.ts";
import { DeliveryCard, DeliveryDrag } from "./delivery-card.ts";

/** This many fit without much scrolling. */
const SHOWN = 8;

/** A day that takes deliveries from other days. */
export const DayColumn = ({ planned, model }: { planned: PlannedDay; model: DeliveriesModel }): void => {
  const { day, orders, stops } = planned;
  const target = remember(() => new DropTargetState());
  const showsAll = rememberSaveable(() => mutableStateOf(false));
  const { stopsPerDay } = SHOPS[model.shop];
  const isToday = day === model.today;
  const isFull = stops > stopsPerDay;
  const near = dayNear(day, model.today);
  const shown = showsAll.value ? orders : orders.slice(0, SHOWN);
  Column({
    as: "section", horizontalAlignment: "stretch",
    modifier: Modifier.semantics(dayFull(day)).padding(8).borderRadius(Shapes.medium).background(target.isOver ? Colors.primaryContainer : Colors.surface)
      .css({ gap: "8px", "min-width": "0", outline: `2px ${target.isPossible ? "dashed" : "solid"} ${target.isPossible ? Colors.primaryText : "transparent"}`, "outline-offset": "-2px" })
      .then(dragAndDropTarget({ accepts: DeliveryDrag, label: near, state: target, canDrop: (order) => model.canMoveTo(order, day), onDrop: (order) => model.moveToDay(order, day) })),
  }, () => {
    Column({ modifier: Modifier.padding({ horizontal: 4, top: 2 }), horizontalAlignment: "stretch" }, () => {
      Row({ wrap: true, modifier: Modifier.css({ "column-gap": "6px", "align-items": "baseline" }) }, () => {
        Text(near, { as: "h2", style: Typography.titleSmall, color: isToday ? Colors.primaryText : undefined });
        if (near !== dayShort(day)) Text(dayShort(day), { style: Typography.bodySmall, color: Colors.muted });
      });
      Text(isFull ? `${stops} van stops, ${stops - stopsPerDay} too many` : `${stops} of ${stopsPerDay} van stops`, { style: Typography.bodySmall, color: isFull ? Colors.error : Colors.muted, fontWeight: isFull ? 600 : 400 });
      LinearProgressIndicator({ label: `Van on ${near}`, progress: Math.min(1, stops / stopsPerDay), valueText: `${stops} of ${stopsPerDay} stops`, colors: { indicator: isFull ? Colors.error : Colors.primary }, modifier: Modifier.margin({ top: 4 }) });
    });
    if (!orders.length) Text(day < model.today ? "Nothing left the shop" : "Nothing planned", { as: "p", style: Typography.bodySmall, color: Colors.muted, modifier: Modifier.padding({ horizontal: 4, vertical: 12 }) });
    Column({ as: "ul", horizontalAlignment: "stretch", modifier: Modifier.margin(0).padding(0).css({ "list-style": "none", gap: "8px" }) }, () => {
      for (const order of shown) key(order.number, () => DeliveryCard({ order, model }));
    });
    if (orders.length > SHOWN) {
      Button({ variant: "text", size: "small", onClick: () => { showsAll.value = !showsAll.value; } }, () => Text(showsAll.value ? "Show fewer" : `Show ${count(orders.length - SHOWN, "more", "more")}`));
    }
  });
};
