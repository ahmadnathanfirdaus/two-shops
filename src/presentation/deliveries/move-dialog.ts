import { Alignment, Arrangement, Column, Form, Modifier, Row, mutableStateOf, remember } from "compose-typescript";
import type { LocalDate, LocalTime } from "compose-typescript/date";
import { Button, Dialog, Text, Typography } from "compose-typescript/ui";
import { DatePickerField, TimePickerField } from "compose-typescript/ui/date";
import { addDays, type Day } from "../../domain/calendar.ts";
import type { DeliverySlot, Order } from "../../domain/order.ts";
import { deliveryText } from "../orders/order-parts.ts";

export interface MoveDialogProps {
  /** null while nothing is being moved. */
  order: Order | null;
  today: Day;
  onMove: (slot: DeliverySlot) => void;
  onClose: () => void;
}
/** The way to another day that needs no dragging, and the only one to another time. */
export const MoveDialog = ({ order, today, onMove, onClose }: MoveDialogProps): void => {
  Dialog({ open: order !== null, onDismissRequest: onClose, label: "Move delivery" }, () => {
    if (order) MoveForm({ order, today, onMove, onClose });
  });
};

const MoveForm = ({ order, today, onMove, onClose }: MoveDialogProps & { order: Order }): void => {
  const { delivery } = order;
  const day = remember(order.number, () => mutableStateOf<LocalDate | null>(delivery.day < today ? today : delivery.day));
  const from = remember(order.number, () => mutableStateOf<LocalTime | null>(delivery.from));
  const to = remember(order.number, () => mutableStateOf<LocalTime | null>(delivery.to));
  const isBackwards = from.value !== null && to.value !== null && to.value <= from.value;
  const slot = day.value && from.value && to.value && !isBackwards ? { day: day.value, from: from.value, to: to.value } : null;
  Form({ label: "Move delivery", onSubmit: () => { if (slot) onMove(slot); } }, () => {
    Column({ verticalArrangement: Arrangement.spacedBy(16), horizontalAlignment: Alignment.Stretch }, () => {
      Column(() => {
        Text(`Move ${order.number}`, { as: "h2", style: Typography.title });
        Text(`${order.customer.name}. ${deliveryText(order, today)}`, { as: "p" });
      });
      DatePickerField({ label: "Day", value: day.value, onValueChange: (value) => { day.value = value; }, min: today, max: addDays(today, 60), showOutsideDates: false });
      Row({ horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: Alignment.Top }, () => {
        TimePickerField({ label: "From", value: from.value, onValueChange: (value) => { from.value = value; }, minuteStep: 15, modifier: Modifier.weight(1) });
        TimePickerField({ label: "To", value: to.value, onValueChange: (value) => { to.value = value; }, minuteStep: 15, modifier: Modifier.weight(1), error: isBackwards ? "Has to be later than the start." : null });
      });
      Row({ horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End), wrap: true }, () => {
        Button({ variant: "outlined", onClick: onClose }, () => Text("Cancel"));
        Button({ type: "submit", enabled: slot !== null }, () => Text("Move"));
      });
    });
  });
};
