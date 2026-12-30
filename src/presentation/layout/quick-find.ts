import { Column, Icon, Modifier, Row, key, rememberViewModel } from "compose-typescript";
import { Button, Colors, SearchBar, SearchSuggestion, SearchSuggestionList, Text, Typography } from "compose-typescript/ui";
import { services } from "../../di/container.ts";
import { fits, wordsOf } from "../../domain/search.ts";
import { SHOPS, otherShop } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { Icons, type IconName } from "../shared/icons.ts";
import { STATUS_NAMES } from "../orders/order-status.ts";
import { rememberNavigate } from "./navigate.ts";
import { PLACES, SETTINGS, orderHref, productHref } from "./places.ts";
import { QuickFindModel } from "./quick-find-model.ts";

const FIELD_ID = "quick-find";
/** Opens the search from a shortcut. The field takes the focus, and shows what can be found as soon as it has it. */
export const openQuickFind = (): void => {
  const root = document.getElementById(FIELD_ID);
  // On phones the field hides behind a button.
  const button = root?.parentElement?.querySelector<HTMLElement>("button[aria-label]");
  const input = root?.querySelector("input");
  if (input?.offsetParent) input.focus();
  else button?.click();
};

interface Command {
  text: string;
  icon: IconName;
  run: () => void;
}
const Suggestion = ({ icon, title, note, onClick }: { icon: IconName; title: string; note?: string; onClick: () => void }): void => {
  SearchSuggestion({ onClick, leadingIcon: () => Icon(Icons[icon], { size: 18, modifier: Modifier.color(Colors.muted) }) }, () => {
    Row({ wrap: true, modifier: Modifier.weight(1).css({ "column-gap": "8px", "align-items": "baseline", "min-width": "0" }) }, () => {
      Text(title);
      if (note) Text(note, { style: Typography.bodySmall, color: Colors.muted });
    });
  });
};

/** Pages, commands, orders, and products of both shops, from one field. */
export const QuickFind = (app: AppModel): void => {
  const navigate = rememberNavigate();
  const model = rememberViewModel(() => {
    const { orders, products } = services();
    return new QuickFindModel({ orders, products });
  });
  const query = model.query.value;
  const words = wordsOf(query);
  // An order and a product bring their own shop. See their pages.
  const leaveTo = (href: string): void => {
    model.setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
    navigate(href);
  };
  const commands: Command[] = [
    ...[...PLACES, SETTINGS].map((place) => ({ text: place.label, icon: place.icon, run: () => leaveTo(place.href) })),
    { text: "New product", icon: "add", run: () => leaveTo("/product") },
    { text: "Scan a slip", icon: "scan", run: () => leaveTo("/orders?scan=1") },
    { text: `Go to ${SHOPS[otherShop(app.shop)].name}`, icon: "swap", run: () => leaveTo(`/?shop=${otherShop(app.shop)}`) },
  ];
  const { orders, products } = model.hits.value;
  const shown = commands.filter((command) => fits(command.text, words));

  SearchBar({
    label: "Find anything", placeholder: "Find orders, products, pages", clearLabel: "Clear", closeLabel: "Close search", dismissOnBack: true,
    value: query, onValueChange: model.setQuery, expanded: model.isOpen.value, onExpandedChange: model.setOpen,
    inlineFrom: "md", collapsedToIcon: true, modifier: Modifier.id(FIELD_ID).widthIn({ max: 460 }),
    onSearch: () => {
      const [order] = orders;
      const [product] = products;
      if (order) leaveTo(orderHref(order.number));
      else if (product) leaveTo(productHref(product.id));
    },
  }, () => {
    SearchSuggestionList({ label: "Results" }, () => {
      for (const order of orders) {
        key(order.number, () => Suggestion({
          icon: "orders", title: `${order.number}, ${order.customer.name}`, note: STATUS_NAMES[order.status], onClick: () => leaveTo(orderHref(order.number)),
        }));
      }
      for (const product of products) {
        key(product.id, () => Suggestion({ icon: "products", title: product.name, note: SHOPS[product.shop].name, onClick: () => leaveTo(productHref(product.id)) }));
      }
      for (const { text, icon, run } of shown) key(text, () => Suggestion({ icon, title: text, onClick: run }));
    });
    if (model.status.value === "failed") {
      Column({ modifier: Modifier.padding(12) }, () => {
        Text("Orders and products could not be loaded.", { as: "p", color: Colors.error });
        Button({ variant: "text", onClick: model.load }, () => Text("Try again"));
      });
    } else if (words.length && !orders.length && !products.length && !shown.length) {
      Text(model.status.value === "loading" ? "Looking…" : `Nothing found for “${query}”. Try a number, a name, or a town.`, { as: "p", color: Colors.muted, modifier: Modifier.padding(12) });
    }
  });
};
