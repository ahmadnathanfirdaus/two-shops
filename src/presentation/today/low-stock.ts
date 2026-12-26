import { Link, Modifier, visibleIn } from "compose-typescript";
import { Colors, Table, Text } from "compose-typescript/ui";
import type { LowProduct } from "../../domain/today.ts";
import { productHref } from "../layout/places.ts";
import { count, number } from "../shared/format.ts";

const lasts = ({ product, days }: LowProduct): string => (product.stock <= 0 ? "Sold out" : days === null ? "Not selling" : days < 1 ? "Less than a day" : count(days, "day"));

const oneLine = Modifier.css({ "white-space": "nowrap" });
/** The one column that a phone can do without. */
const wide = visibleIn({ from: "sm", display: "table-cell" });

export const LowStockTable = (low: LowProduct[]): void => {
  Table<LowProduct>({
    caption: "Products to order again", rows: low, rowKey: ({ product }) => product.id, parts: { caption: Modifier.css({ display: "none" }) },
    columns: [
      { header: "Product", cell: ({ product }) => Link({ href: productHref(product.id) }, () => Text(product.name)) },
      { header: "In stock", align: "end", cell: ({ product }) => number(product.stock) },
      { header: "To pack", align: "end", headerModifier: wide, cell: ({ promised }) => number(promised), cellModifier: ({ promised, product }) => (promised > product.stock ? wide.color(Colors.error).css({ "font-weight": "600" }) : wide) },
      { header: "Lasts", align: "end", cell: lasts, cellModifier: ({ product }) => (product.stock <= 0 ? oneLine.color(Colors.error).css({ "font-weight": "600" }) : oneLine) },
    ],
  });
};
