import { Element, Image, Link, Modifier, Row, remember, rememberDataTableState, type DataColumn } from "compose-typescript";
import { Colors, DataTable, Shapes, Text } from "compose-typescript/ui";
import { daysLeft, placesIn, stockLevel, type Category, type Product } from "../../domain/product.ts";
import type { AppModel } from "../app-model.ts";
import { productHref } from "../layout/places.ts";
import { count, money, number } from "../shared/format.ts";
import { scaledColumns } from "../shared/scaled-columns.ts";
import { textScale } from "../shared/screen.ts";
import { rememberSharedDensity } from "../shared/shared-density.ts";
import type { OnStock } from "./product-grid.ts";
import { StockField, StockNote } from "./stock-field.ts";

const LEVELS = ["none", "low", "enough"];
const columnsFor = (categories: readonly Category[], weekly: ReadonlyMap<string, number>, onStock: OnStock): DataColumn<Product>[] => {
  const names = new Map(placesIn(categories).map((place) => [place.id, place.name]));
  const lasts = (p: Product): number | null => daysLeft(p.stock, weekly.get(p.id) ?? 0);
  return [
    {
      id: "name", header: "Product", value: (p) => p.name, minWidth: 236, pin: "start", hideable: false,
      cell: (p) => Row({ verticalAlignment: "center", modifier: Modifier.css({ gap: "10px" }) }, () => {
        if (p.picture) Image({ src: p.picture, contentDescription: "", width: 32, height: 32, modifier: Modifier.size(32).borderRadius(Shapes.extraSmall).css({ "flex-shrink": "0" }) });
        else Element("span", { modifier: Modifier.size(32).background(Colors.surfaceVariant).borderRadius(Shapes.extraSmall).css({ "flex-shrink": "0" }) });
        Link({ href: productHref(p.id) }, () => Text(p.name));
      }),
      interactive: true,
    },
    { id: "category", header: "Category", value: (p) => names.get(p.categoryId) ?? "", minWidth: 146, groupable: true },
    { id: "sku", header: "SKU", value: (p) => p.sku, width: 124, initiallyHidden: true },
    { id: "price", header: "Price", value: (p) => p.price / 100, cell: (p) => money(p.price), width: 112, align: "end", descendingFirst: true },
    { id: "stock", header: "Stock", value: (p) => p.stock, cell: (p) => StockField({ product: p, onChange: onStock }), width: 172, interactive: true },
    { id: "level", header: "State", value: (p) => stockLevel(p), compare: (a, b) => LEVELS.indexOf(stockLevel(a)) - LEVELS.indexOf(stockLevel(b)), cell: (p) => StockNote(p), width: 134 },
    { id: "weekly", header: "Sold a week", value: (p) => weekly.get(p.id) ?? 0, cell: (p) => number(Math.round(weekly.get(p.id) ?? 0)), width: 156, align: "end", descendingFirst: true, initiallyHidden: true },
    { id: "lasts", header: "Lasts", value: (p) => lasts(p) ?? 9999, cell: (p) => { const days = lasts(p); return days === null ? "–" : count(days, "day"); }, width: 120, align: "end", initiallyHidden: true },
  ];
};

export interface ProductTableProps {
  products: readonly Product[];
  categories: readonly Category[];
  weekly: ReadonlyMap<string, number>;
  shop: string;
  app: AppModel;
  onStock: OnStock;
}
export const ProductTable = ({ products, categories, weekly, shop, app, onStock }: ProductTableProps): void => {
  const state = rememberDataTableState({ storageKey: `products-${shop}`, initialSort: [{ column: "name", descending: false }], initialDensity: app.density });
  rememberSharedDensity(state, app);
  const scale = textScale(app);
  const columns = remember(categories, weekly, scale, () => scaledColumns(columnsFor(categories, weekly, onStock), scale));
  DataTable<Product>({ caption: "Products", hideCaption: true, columns, rows: products, rowKey: (p) => p.id, rowLabel: (p) => p.name, state, navigation: "grid", hasColumnMenu: true });
};
