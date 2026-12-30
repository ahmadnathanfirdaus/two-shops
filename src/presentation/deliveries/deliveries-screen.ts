import { Alignment, Element, Icon, Modifier, Row, key } from "compose-typescript";
import { Card, ChipGroup, Colors, FilterChip, IconButton, LinkButton, SkeletonCard, Text, UiStateContent } from "compose-typescript/ui";
import { addDays, weekOf } from "../../domain/calendar.ts";
import { DELIVERY_METHODS } from "../../domain/order.ts";
import { count } from "../shared/format.ts";
import { Icons } from "../shared/icons.ts";
import { dataOf } from "../shared/load.ts";
import { PageFrame } from "../shared/page-frame.ts";
import { PeriodButton } from "../shared/period-button.ts";
import { DayColumn } from "./day-column.ts";
import { MAX_DAYS, type DeliveriesModel } from "./deliveries-model.ts";
import { MoveDialog } from "./move-dialog.ts";

const METHOD_CHOICES = { van: "Van", courier: "Courier", collect: "Collect" } as const;
/** All seven days of a week next to each other where there is room, and below each other on a phone. */
const board = Modifier.fillMaxWidth().css({ display: "grid", gap: "12px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" })
  .sm((m) => m.css({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" })).md((m) => m.css({ "grid-template-columns": "repeat(3, minmax(0, 1fr))" }))
  .lg((m) => m.css({ "grid-template-columns": "repeat(4, minmax(0, 1fr))" }));

export const DeliveriesScreen = (model: DeliveriesModel): void => {
  const orders = dataOf(model.orders.value) ?? [];
  const late = model.lateOf(orders);
  const { value: method } = model.method;
  PageFrame({
    title: "Deliveries",
    actions: () => Row({ modifier: Modifier.css({ gap: "6px" }) }, () => {
      IconButton({ contentDescription: "Earlier days", variant: "outlined", onClick: () => model.turn(-1) }, () => Icon(Icons.back));
      PeriodButton({
        label: "Days to plan", modifier: Modifier.weight(1), value: model.period.value, onChange: (period) => { if (period) model.setPeriod(period); }, max: addDays(model.today, 60),
        presets: [
          { label: "Next 7 days", rangeOf: (today) => ({ start: today, end: addDays(today, 6) }) },
          { label: "This week", rangeOf: (today) => weekOf(today) },
          { label: `Next ${MAX_DAYS} days`, rangeOf: (today) => ({ start: today, end: addDays(today, MAX_DAYS - 1) }) },
        ],
      });
      IconButton({ contentDescription: "Later days", variant: "outlined", onClick: () => model.turn(1) }, () => Icon(Icons.forward));
    }),
    lead: "Drag a delivery to another day, or use the button on it.",
  }, () => {
    ChipGroup({ label: "How they leave", selectionMode: "single" }, () => {
      FilterChip({ label: "All", selected: method === null, onClick: () => { model.method.value = null; }, showCheck: false });
      for (const id of DELIVERY_METHODS) key(id, () => FilterChip({ label: METHOD_CHOICES[id], selected: method === id, onClick: () => { model.method.value = id; }, showCheck: false }));
    });
    if (late.length) {
      Card({ colors: { container: Colors.errorContainer, content: Colors.onErrorContainer }, contentPadding: { horizontal: 16, vertical: 8 }, horizontalAlignment: Alignment.Stretch }, () => {
        Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.css({ gap: "4px 12px" }) }, () => {
          Icon(Icons.warning, { size: 20 });
          Text(`${count(late.length, "order")} should have left before today.`, { modifier: Modifier.weight(1).css({ "min-width": "8rem" }) });
          LinkButton({ href: "/orders?view=late", variant: "text", size: "small", colors: { content: Colors.onErrorContainer } }, () => Text("See them"));
        });
      });
    }
    UiStateContent({
      state: model.orders.value, labels: { failed: "The deliveries could not be loaded." }, isEmpty: () => false,
      loading: () => Element("div", { modifier: board }, () => {
        SkeletonCard({ lines: 4 });
        SkeletonCard({ lines: 6 });
        SkeletonCard({ lines: 3 });
        SkeletonCard({ lines: 5 });
      }),
    }, (list) => {
      Element("div", { modifier: board.xl((m) => m.css({ "grid-template-columns": "repeat(7, minmax(0, 1fr))" })) }, () => {
        for (const planned of model.daysOf(list)) key(planned.day, () => DayColumn({ planned, model }));
      });
    });
  });
  const moving = orders.find((order) => order.number === model.movingNumber.value) ?? null;
  MoveDialog({ order: moving, today: model.today, onMove: (slot) => { if (moving) model.move(moving, slot); }, onClose: () => { model.movingNumber.value = null; } });
};
