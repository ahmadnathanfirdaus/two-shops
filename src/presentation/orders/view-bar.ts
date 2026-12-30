import { Arrangement, Alignment, Box, Column, Form, Icon, Modifier, Row, key, mutableStateOf, remember, type DataTableState } from "compose-typescript";
import { Button, ChipGroup, FilterChip, Popup, Text, TextField } from "compose-typescript/ui";
import { Icons } from "../shared/icons.ts";
import { READY_VIEWS } from "./order-views.ts";
import type { OrdersModel } from "./orders-model.ts";

const SaveView = ({ model, table }: { model: OrdersModel; table: DataTableState }): void => {
  const isOpen = remember(() => mutableStateOf(false));
  const name = remember(() => mutableStateOf(""));
  const error = remember(() => mutableStateOf<string | null>(null));
  const save = (): void => {
    const clean = name.value.trim();
    if (!clean) {
      error.value = "Give it a name.";
      return;
    }
    // The height of the rows belongs to the person and not to a view.
    const { density: _, ...view } = table.saveView();
    model.saveView(view, clean);
    isOpen.value = false;
    name.value = "";
  };
  Box(() => {
    Button({
      variant: "text", size: "small", leadingIcon: () => Icon(Icons.save, { size: 18 }), onClick: () => { isOpen.value = true; },
      modifier: Modifier.attrs({ "aria-haspopup": "dialog", "aria-expanded": String(isOpen.value) }),
    }, () => Text("Save this view"));
    Popup({ expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: "Save this view", align: "start" }, () => {
      Form({ label: "Save this view", onSubmit: save }, () => {
        Column({ verticalArrangement: Arrangement.spacedBy(12), horizontalAlignment: "stretch", modifier: Modifier.widthIn({ min: 240 }) }, () => {
          TextField({
            label: "Name of the view", placeholder: "Large orders", supportingText: "Keeps the search, filters, order, and columns.", value: name.value, error: error.value, maxLength: 30, autofocus: true,
            onValueChange: (text) => {
              name.value = text;
              error.value = null;
            },
          });
          Button({ type: "submit" }, () => Text("Save"));
        });
      });
    });
  });
};

/** Ready questions, and those that somebody saved. */
export const ViewBar = ({ model, table }: { model: OrdersModel; table: DataTableState }): void => {
  const own = model.ownViews.value;
  const ready = READY_VIEWS.find(({ view }) => table.isShowing(view));
  const ownShown = own.find((view) => table.isShowing(view));
  Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.fillMaxWidth().css({ gap: "8px" }) }, () => {
    ChipGroup({ label: "Views", selectionMode: "single", scrollable: true }, () => {
      for (const { id, name, view } of READY_VIEWS) key(id, () => FilterChip({ label: name, selected: !ownShown && ready?.id === id, onClick: () => table.showView(view), showCheck: false }));
      for (const view of own) key(`own ${view.name}`, () => FilterChip({ label: view.name, selected: ownShown === view, onClick: () => table.showView(view), showCheck: false, leadingIcon: () => Icon(Icons.save, { size: 16 }) }));
    });
    if (ownShown) Button({ variant: "text", size: "small", onClick: () => model.removeView(ownShown.name) }, () => Text("Forget this view"));
    else if (!ready) SaveView({ model, table });
  });
};
