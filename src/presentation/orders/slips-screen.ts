import { Alignment, Arrangement, Column, Icon, Modifier, Row, UiState, ViewModel, key, mutableStateOf, widgetCss } from "compose-typescript";
import { Button, CircularProgressIndicator, Colors, EmptyState, LinkButton, Text, Typography, UiStateContent } from "compose-typescript/ui";
import type { Order } from "../../domain/order.ts";
import type { OrderRepository } from "../../domain/repositories.ts";
import { count } from "../shared/format.ts";
import { Icons } from "../shared/icons.ts";
import { loadInto } from "../shared/load.ts";
import { Slip } from "./slip.ts";

export class SlipsModel extends ViewModel {
  readonly slips = mutableStateOf<UiState<Order[]>>(UiState.loading);
  constructor(numbers: readonly string[], orders: OrderRepository) {
    super();
    loadInto(this.slips, this.viewModelScope, async (signal) => {
      const found = await Promise.all(numbers.map((number) => orders.find(number, signal)));
      return found.filter((order) => order !== null);
    });
  }
}

/** Each slip on a sheet of its own, and nothing else on the paper. */
const useSlipCss = widgetCss("slips", ["@page{margin:12mm}@media print{[data-no-print]{display:none!important}[data-slip-list]{padding:0!important}[data-slip]{break-after:page;padding:0!important;width:100%!important}body{background:#fff!important}}"]);

export const SlipsScreen = (model: SlipsModel): void => {
  useSlipCss();
  const state = model.slips.value;
  const ready = state.status === "success" ? state.data.length : 0;
  Column({ as: "main", modifier: Modifier.fillMaxWidth().attr("tabindex", -1).css({ outline: "none" }), horizontalAlignment: Alignment.CenterHorizontally }, () => {
    Row({
      wrap: true, verticalAlignment: Alignment.CenterVertically,
      modifier: Modifier.attr("data-no-print", "").fillMaxWidth().padding({ horizontal: 16, vertical: 10 }).background(Colors.surface).position("sticky", { top: 0 }).zIndex(10).css({ gap: "8px 16px", "border-bottom": `1px solid ${Colors.outline}` }),
    }, () => {
      Text(ready ? count(ready, "slip") : "Slips", { as: "h1", style: Typography.title });
      Text("The code opens the order when somebody scans it.", { modifier: Modifier.weight(1).css({ "min-width": "14rem" }), color: Colors.muted });
      LinkButton({ href: "/orders", variant: "outlined" }, () => Text("Back to orders"));
      Button({ enabled: ready > 0, leadingIcon: () => Icon(Icons.print, { size: 18 }), onClick: () => print() }, () => Text("Print"));
    });
    UiStateContent({
      state, labels: { failed: "The slips could not be loaded." }, loading: () => CircularProgressIndicator({ label: "Loading slips", modifier: Modifier.margin(48) }),
      empty: () => EmptyState({ icon: () => Icon(Icons.print), title: "No slips to print", text: "Choose some orders in the table, and then “Print slips”.", actions: () => LinkButton({ href: "/orders" }, () => Text("Choose orders")) }),
    }, (orders) => {
      Column({ horizontalAlignment: Alignment.CenterHorizontally, modifier: Modifier.fillMaxWidth().padding({ vertical: 20 }).attr("data-slip-list", ""), verticalArrangement: Arrangement.spacedBy(20) }, () => {
        for (const order of orders) key(order.number, () => Slip(order));
      });
    });
  });
};
