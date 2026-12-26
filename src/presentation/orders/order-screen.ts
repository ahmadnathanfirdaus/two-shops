import { Alignment, Arrangement, Box, Column, Element, Form, Icon, Modifier, PageTitle, Row, mutableStateOf, remember } from "compose-typescript";
import { QrCode, downloadQrCode } from "compose-typescript/qr";
import { Breadcrumbs, Button, Card, DropdownMenu, EmptyState, IconButton, LinkButton, SkeletonCard, Text, TextArea, Typography, UiStateContent } from "compose-typescript/ui";
import { isOpen as isOrderOpen, nextStatus, type Order } from "../../domain/order.ts";
import type { AppModel } from "../app-model.ts";
import { MoveDialog } from "../deliveries/move-dialog.ts";
import { slipsHref } from "../layout/places.ts";
import { Icons } from "../shared/icons.ts";
import { PageFrame, Section } from "../shared/page-frame.ts";
import { OrderMenu } from "./order-menu.ts";
import type { OrderModel } from "./order-model.ts";
import { CustomerBlock, OrderHistory, OrderItems, deliveryText } from "./order-parts.ts";
import { STATUS_ACTIONS, StatusMark } from "./order-status.ts";
import { slipAddress } from "./slip.ts";

const two = Modifier.fillMaxWidth().css({ display: "grid", gap: "28px 24px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" }).lg((m) => m.css({ "grid-template-columns": "minmax(0, 7fr) minmax(0, 4fr)" }));
const stack = Modifier.css({ display: "grid", gap: "28px", "grid-template-columns": "minmax(0, 1fr)" });

const NoteForm = (model: OrderModel): void => {
  Form({ label: "Add a note", onSubmit: model.addNote }, () => {
    Column({ verticalArrangement: Arrangement.spacedBy(8), horizontalAlignment: Alignment.Stretch }, () => {
      TextArea({ label: "Note for the others", placeholder: "Called back, wants it after Friday", value: model.note.value, onValueChange: (text) => { model.note.value = text; }, rows: 2, autoGrow: true, maxLength: 280 });
      Button({ type: "submit", variant: "outlined", modifier: Modifier.align("flex-start"), enabled: model.note.value.trim() !== "" }, () => Text("Add note"));
    });
  });
};

const SlipCard = (order: Order): void => {
  Card({ horizontalAlignment: Alignment.Stretch }, () => {
    Row({ modifier: Modifier.css({ gap: "16px" }), wrap: true }, () => {
      QrCode({ text: slipAddress(order.number), contentDescription: `Code that opens the order ${order.number}`, quietZone: 2, modifier: Modifier.width(104) });
      Column({ modifier: Modifier.weight(1).css({ "min-width": "10rem" }), verticalArrangement: Arrangement.spacedBy(8) }, () => {
        Text("Scan it at the shelf or in the van to come back to this order.", { as: "p", style: Typography.bodySmall });
        LinkButton({ href: slipsHref([order.number]), variant: "outlined", size: "small", leadingIcon: () => Icon(Icons.print, { size: 18 }) }, () => Text("Print slip"));
        Button({ variant: "text", size: "small", leadingIcon: () => Icon(Icons.download, { size: 18 }), onClick: () => void downloadQrCode({ text: slipAddress(order.number), fileName: order.number }) }, () => Text("Save the code"));
      });
    });
  });
};

const OrderActions = ({ order, model, app }: { order: Order; model: OrderModel; app: AppModel }): void => {
  const isMenuOpen = remember(() => mutableStateOf(false));
  const close = (): void => { isMenuOpen.value = false; };
  const next = nextStatus(order);
  if (next) Button({ onClick: () => model.setStatus([order], next) }, () => Text(STATUS_ACTIONS[next]));
  Box(() => {
    IconButton({
      contentDescription: "More for this order", variant: "outlined", onClick: () => { isMenuOpen.value = true; }, modifier: Modifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isMenuOpen.value) }),
    }, () => Icon(Icons.more, { strokeWidth: 3 }));
    DropdownMenu({ expanded: isMenuOpen.value, onDismissRequest: close, label: `Order ${order.number}`, align: "end" }, () => OrderMenu({ order, app, onStatus: model.setStatus, onClose: close }));
  });
};

const OrderContent = ({ order, model }: { order: Order; model: OrderModel }): void => {
  Element("div", { modifier: two }, () => {
    Element("div", { modifier: stack }, () => {
      Section({ title: "Items" }, () => OrderItems(order));
      Section({ title: "History" }, () => {
        Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(20), horizontalAlignment: Alignment.Stretch }, () => {
          NoteForm(model);
          OrderHistory({ order, today: model.today });
        });
      });
    });
    Element("div", { modifier: stack }, () => {
      Section({ title: "Delivery" }, () => Card({ horizontalAlignment: Alignment.Stretch, verticalArrangement: Arrangement.spacedBy(12) }, () => {
        Text(deliveryText(order, model.today), { as: "p" });
        if (isOrderOpen(order)) Button({ variant: "outlined", modifier: Modifier.align("flex-start"), leadingIcon: () => Icon(Icons.calendar, { size: 18 }), onClick: () => { model.isMoving.value = true; } }, () => Text("Change day or time"));
      }));
      Section({ title: "Customer" }, () => Card({ horizontalAlignment: Alignment.Stretch }, () => CustomerBlock(order)));
      Section({ title: "Slip" }, () => SlipCard(order));
    });
  });
  MoveDialog({ order: model.isMoving.value ? order : null, today: model.today, onMove: model.move, onClose: () => { model.isMoving.value = false; } });
};

export const OrderScreen = ({ model, app }: { model: OrderModel; app: AppModel }): void => {
  const state = model.order.value;
  const order = state.status === "success" ? state.data[0] : undefined;
  PageTitle(`Order ${model.number}`);
  PageFrame({
    title: model.number, above: () => Breadcrumbs({ items: [{ label: "Orders", href: "/orders" }, { label: model.number }] }),
    lead: () => { if (order) Row({ modifier: Modifier.css({ "min-height": "26px" }) }, () => StatusMark(order, model.today)); },
    actions: order ? () => OrderActions({ order, model, app }) : undefined,
  }, () => {
    UiStateContent({
      state, labels: { failed: "The order could not be loaded." }, loading: () => SkeletonCard({ lines: 8 }),
      empty: () => EmptyState({
        icon: () => Icon(Icons.orders), title: `There is no order ${model.number}`, text: "The number may be from another shop, or from before two years ago.",
        actions: () => LinkButton({ href: "/orders" }, () => Text("See all orders")),
      }),
    }, ([found]) => OrderContent({ order: found, model }));
  });
};
