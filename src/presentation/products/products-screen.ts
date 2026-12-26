import { Alignment, Column, Element, Icon, Modifier, Row, mutableStateOf, remember, rememberSaveable, visibleIn } from "compose-typescript";
import { Button, EmptyState, FilterChip, LinkButton, ModalBottomSheet, SegmentedButton, SingleChoiceSegmentedButtonRow, SkeletonCard, Text, TextField, Typography, UiStateContent, Colors } from "compose-typescript/ui";
import { placesIn } from "../../domain/product.ts";
import type { AppModel } from "../app-model.ts";
import { count } from "../shared/format.ts";
import { Icons } from "../shared/icons.ts";
import { PageFrame } from "../shared/page-frame.ts";
import { CategoryTree } from "./category-tree.ts";
import { ProductGrid } from "./product-grid.ts";
import { ProductTable } from "./product-table.ts";
import type { ProductsModel, Shelf } from "./products-model.ts";

type Layout = "grid" | "table";

/** Next to the products on wide screens, and in a sheet everywhere else. */
const Categories = ({ model, shelf }: { model: ProductsModel; shelf: Shelf }): void => {
  CategoryTree({ categories: shelf.categories, products: shelf.products, selected: model.categoryId.value, onSelect: (id) => { model.categoryId.value = id; } });
};
const CategorySheet = ({ model, shelf }: { model: ProductsModel; shelf: Shelf }): void => {
  const isOpen = remember(() => mutableStateOf(false));
  const { value: chosen } = model.categoryId;
  const name = chosen ? [...shelf.categories, ...placesIn(shelf.categories)].find((c) => c.id === chosen)?.name : undefined;
  Button({ variant: "outlined", leadingIcon: () => Icon(Icons.folder, { size: 18 }), onClick: () => { isOpen.value = true; }, modifier: visibleIn({ until: "lg", display: "inline-flex" }).attr("aria-haspopup", "dialog") }, () => Text(name ?? "All categories"));
  ModalBottomSheet({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: "Categories", dragHandleLabel: "Resize", skipPartiallyExpanded: true }, () => {
    Text("Categories", { as: "h2", style: Typography.title, modifier: Modifier.margin({ bottom: 8 }) });
    Categories({ model, shelf });
    Button({ onClick: () => { isOpen.value = false; }, modifier: Modifier.fillMaxWidth().margin({ top: 16 }) }, () => Text(`Show ${count(model.shown(shelf).length, "product")}`));
  });
};

const Content = ({ model, shelf, app, layout }: { model: ProductsModel; shelf: Shelf; app: AppModel; layout: Layout }): void => {
  const products = model.shown(shelf);
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "16px" }), horizontalAlignment: Alignment.Stretch }, () => {
    Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.css({ gap: "8px" }) }, () => {
      TextField({
        label: "Search products", hideLabel: true, placeholder: "Name, SKU, or tag", type: "search", value: model.query.value, onValueChange: (text) => { model.query.value = text; },
        modifier: Modifier.css({ flex: "1 1 220px" }),
      });
      CategorySheet({ model, shelf });
      FilterChip({ label: "Running out", selected: model.onlyLow.value, onClick: () => { model.onlyLow.value = !model.onlyLow.value; } });
    });
    Text(count(products.length, "product"), { as: "p", style: Typography.bodySmall, color: Colors.muted, modifier: Modifier.semantics({ liveRegion: "polite" }) });
    if (!products.length) {
      EmptyState({
        icon: () => Icon(Icons.products), title: "No product fits", text: "Try another word, or look in all categories.", actions: () => Button({ variant: "outlined", onClick: model.clearFilters }, () => Text("Show all products")),
      });
    } else if (layout === "grid") ProductGrid({ products, onStock: model.setStock });
    else ProductTable({ products, categories: shelf.categories, weekly: shelf.weekly, shop: model.shop, app, onStock: model.setStock });
  });
};

const Loading = (): void => {
  Element("div", { modifier: Modifier.css({ display: "grid", gap: "16px", "grid-template-columns": "repeat(auto-fill, minmax(190px, 1fr))" }) }, () => {
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8]) {
      // compose-ignore loop-without-key: always the same eight
      SkeletonCard({ mediaHeight: 140, lines: 2, modifier: Modifier.testTag(`skeleton-${i}`) });
    }
  });
};

const beside = Modifier.fillMaxWidth().css({ display: "grid", gap: "24px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" }).lg((m) => m.css({ "grid-template-columns": "230px minmax(0, 1fr)" }));

export const ProductsScreen = ({ model, app }: { model: ProductsModel; app: AppModel }): void => {
  const layout = rememberSaveable(() => mutableStateOf<Layout>("grid"));
  PageFrame({
    title: "Products",
    actions: () => {
      SingleChoiceSegmentedButtonRow({ label: "Layout" }, () => {
        SegmentedButton({ selected: layout.value === "grid", onClick: () => { layout.value = "grid"; }, contentDescription: "Pictures", icon: () => {} }, () => Icon(Icons.grid, { size: 20 }));
        SegmentedButton({ selected: layout.value === "table", onClick: () => { layout.value = "table"; }, contentDescription: "Table", icon: () => {} }, () => Icon(Icons.table, { size: 20 }));
      });
      LinkButton({ href: "/product", leadingIcon: () => Icon(Icons.add, { size: 18 }) }, () => Text("New product"));
    },
  }, () => {
    UiStateContent({ state: model.shelf.value, labels: { failed: "The products could not be loaded." }, loading: () => Loading() }, (shelf) => {
      Element("div", { modifier: beside }, () => {
        Element("div", { modifier: visibleIn({ from: "lg" }).position("sticky", { top: 80 }) }, () => Categories({ model, shelf }));
        Content({ model, shelf, app, layout: layout.value });
      });
    });
  });
};
