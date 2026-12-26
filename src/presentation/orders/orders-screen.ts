import { Box, DisposableEffect, Icon, Modifier, contextMenuItem, lazyComposable, key, mutableStateOf, remember, rememberQuery, rememberDataTableState, type DataTableSelection, type DataTableState } from "compose-typescript";
import { Button, ContextMenuArea, DataTable, DropdownMenu, DropdownMenuItem, EmptyState, LinkButton, Text } from "compose-typescript/ui";
import { ORDER_STATUSES, canBecome, type Order } from "../../domain/order.ts";
import { SHOPS } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { rememberNavigate } from "../layout/navigate.ts";
import { slipsHref } from "../layout/places.ts";
import { count } from "../shared/format.ts";
import { Icons } from "../shared/icons.ts";
import { dataOf } from "../shared/load.ts";
import { PageFrame } from "../shared/page-frame.ts";
import { scaledColumns } from "../shared/scaled-columns.ts";
import { rememberScreenFrom, textScale } from "../shared/screen.ts";
import { rememberSharedDensity } from "../shared/shared-density.ts";
import { orderColumns } from "./order-columns.ts";
import { OrderMenu } from "./order-menu.ts";
import { OrderPeek } from "./order-peek.ts";
import { STATUS_ACTIONS, STATUS_ICONS } from "./order-status.ts";
import { READY_VIEWS } from "./order-views.ts";
import type { OrdersModel } from "./orders-model.ts";
import { ViewBar } from "./view-bar.ts";

const SlipScanner = lazyComposable(() => import("./slip-scanner.ts"));

/** For the chosen orders. Only what is possible for at least one of them is offered, with how many that is. */
const SelectionActions = ({ selection, model }: { selection: DataTableSelection<Order>; model: OrdersModel }): void => {
  const isOpen = remember(() => mutableStateOf(false));
  const { rows, clear } = selection;
  const possible = ORDER_STATUSES.map((status) => ({ status, orders: rows.filter((order) => status !== "new" && canBecome(order, status)) })).filter(({ orders }) => orders.length);
  LinkButton({ href: slipsHref(rows.map((order) => order.number)), variant: "outlined", size: "small", leadingIcon: () => Icon(Icons.print, { size: 18 }) }, () => Text("Print slips"));
  Box(() => {
    Button({
      size: "small", enabled: possible.length > 0, onClick: () => { isOpen.value = true; }, modifier: Modifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }),
    }, () => Text("Change status"));
    DropdownMenu({ expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: "Change status", align: "end" }, () => {
      for (const { status, orders } of possible) {
        key(status, () => DropdownMenuItem({
          leadingIcon: () => Icon(Icons[STATUS_ICONS[status]], { size: 20 }), shortcut: String(orders.length),
          onClick: () => {
            isOpen.value = false;
            clear();
            model.changes.setStatus(orders, status);
          },
        }, () => Text(STATUS_ACTIONS[status])));
      }
    });
  });
};

/** Shows the view that a link asked for, such as "5 more in Orders" on the first page. */
const FollowAddress = (table: DataTableState): void => {
  const wanted = rememberQuery("view");
  DisposableEffect(wanted, () => {
    const ready = READY_VIEWS.find(({ id }) => id === wanted);
    if (ready) table.showView(ready.view);
  });
};

export const OrdersScreen = ({ model, app }: { model: OrdersModel; app: AppModel }): void => {
  const navigate = rememberNavigate();
  const table = rememberDataTableState({ storageKey: `orders-${model.shop}`, initialView: READY_VIEWS[0].view, initialPageSize: 25, initialDensity: app.density });
  rememberSharedDensity(table, app);
  FollowAddress(table);
  const wantsScan = rememberQuery("scan") !== null;
  const isScanning = remember(() => mutableStateOf(false));
  const state = model.orders.value;
  const orders = dataOf(state) ?? [];
  const menu = { app, onStatus: model.changes.setStatus, onPeek: model.peek };
  const scale = textScale(app);
  const columns = remember(model, scale, () => scaledColumns(orderColumns(model.today, menu), scale));
  // Phones show cards, which have no columns to arrange. Their room is better used for the orders.
  const isWide = rememberScreenFrom("sm");
  const peeked = model.peekedNumber.value;

  PageFrame({
    title: "Orders",
    actions: () => Button({ variant: "outlined", leadingIcon: () => Icon(Icons.scan, { size: 18 }), onClick: () => { isScanning.value = true; } }, () => Text("Scan a slip")),
  }, () => {
    ViewBar({ model, table });
    ContextMenuArea<Order>({ label: "Order", onlyItems: true, menu: ({ item }) => OrderMenu({ ...menu, order: item }) }, () => {
      DataTable<Order>({
        caption: `Orders of ${SHOPS[model.shop].name}`, hideCaption: true, columns, rows: orders, rowKey: (order) => order.number, state: table, rowLabel: (order) => order.number,
        labels: { search: "Number, customer, or town", results: (n) => count(n, "order"), selectAll: (n) => `Select all ${count(n, "order")}`, selected: (n) => `${count(n, "order")} selected` },
        searchable: true, selectable: true, hasViewMenu: isWide, hasColumnMenu: true, exportFileName: isWide ? `orders-${model.shop}` : undefined, navigation: "grid",
        pagination: {
          pageSizes: [25, 50, 100],
          labels: {
            navigation: "Pages of orders", first: "First page", previous: "Previous page", next: "Next page", last: "Last page", page: (page) => `Page ${page}`,
            position: (page, pages) => `Page ${page} of ${pages}`, pageSize: "Rows per page", range: (from, to, total) => `${from}–${to} of ${count(total, "order")}`,
          },
        },
        loading: state.status === "loading" || (state.status === "success" && Boolean(state.isRefreshing)), failed: state.status === "error" ? "The orders could not be loaded." : null, onRetry: model.load,
        empty: () => EmptyState({ size: "small", icon: () => Icon(Icons.orders), title: "No orders yet", text: "The first one shows up here as soon as somebody buys something." }),
        rowModifier: (order) => contextMenuItem(order), selectionActions: (selection) => SelectionActions({ selection, model }),
      });
    });
  });
  OrderPeek({ order: (peeked && orders.find((order) => order.number === peeked)) || null, today: model.today, onStatus: model.changes.setStatus, onClose: () => model.peek(null) });
  if (isScanning.value || wantsScan) {
    SlipScanner({
      open: isScanning.value || wantsScan,
      onClose: () => {
        isScanning.value = false;
        if (wantsScan) navigate("/orders", { replace: true });
      },
    });
  }
};
