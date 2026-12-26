import { Alignment, Column, Element, Grid, Link, Modifier, key, visibleIn, visuallyHidden } from "compose-typescript";
import { rememberChartState } from "compose-typescript/charts";
import { Card, Colors, MultiSelect, Table, Text, Typography } from "compose-typescript/ui";
import { changeFrom, stepSizeFor, type SalesStep } from "../../domain/sales.ts";
import { productHref } from "../layout/places.ts";
import { change, count, number, wholeMoney } from "../shared/format.ts";
import { BarChart } from "./bar-chart.ts";
import type { ComparedProduct } from "./sales-model.ts";

const SHOWN = 8;
/** What a phone has no room for. */
const wide = visibleIn({ from: "sm", display: "table-cell" });

/** The bar is part of the table, so the picture and the numbers cannot say different things. */
const Bar = (share: number): void => {
  Element("span", { modifier: Modifier.css({ display: "block", "min-width": "60px" }).semantics({ hidden: true }) }, () => {
    Element("span", { modifier: Modifier.height(14).background(Colors.primary).css({ display: "block", "border-radius": "0 3px 3px 0", "min-width": "2px", "forced-color-adjust": "none" }).style({ width: `${share * 100}%` }) });
  });
};
export const ProductComparison = (products: readonly ComparedProduct[]): void => {
  const top = products.slice(0, SHOWN);
  const largest = top[0]?.amount ?? 1;
  Table<ComparedProduct>({
    caption: "Products by sales", parts: { caption: Modifier.css({ display: "none" }) }, rows: [...top], rowKey: (p) => p.productId, verticalAlign: "middle",
    columns: [
      { header: "Product", headerModifier: Modifier.css({ "min-width": "8.5rem" }), cell: (p) => Link({ href: productHref(p.productId) }, () => Text(p.name)) },
      { header: "Share", headerContent: () => Text("Compared with the best", { modifier: visuallyHidden }), cell: (p) => Bar(p.amount / largest), headerModifier: Modifier.css({ width: "34%" }).sm((m) => m.css({ "min-width": "8rem" })) },
      { header: "Sales", align: "end", cell: (p) => wholeMoney(p.amount) },
      { header: "Pieces", align: "end", headerModifier: wide, cellModifier: wide, cell: (p) => number(p.quantity) },
      { header: "Against before", align: "end", headerModifier: wide, cellModifier: wide, cell: (p) => { const by = changeFrom(p.amount, p.before); return by === null ? "New" : change(by); } },
    ],
  });
};

export interface ProductsOverTimeProps {
  products: readonly ComparedProduct[];
  chosen: readonly string[];
  onChosenChange: (ids: string[]) => void;
  piecesOf: (productId: string) => SalesStep[];
}
/** One small chart for each product, all with the same scale. Pointing at a week in one of them shows it in all. */
export const ProductsOverTime = ({ products, chosen, onChosenChange, piecesOf }: ProductsOverTimeProps): void => {
  const state = rememberChartState();
  const ids = chosen.length ? chosen : products.slice(0, 3).map((p) => p.productId);
  const charts = ids.flatMap((id) => {
    const product = products.find((p) => p.productId === id);
    return product ? [{ product, steps: piecesOf(id) }] : [];
  });
  const largest = Math.max(1, ...charts.flatMap(({ steps }) => steps.map((step) => step.amount)));
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "16px" }), horizontalAlignment: Alignment.Stretch }, () => {
    MultiSelect({
      label: "Products to compare", options: [...products], optionId: (p: ComparedProduct) => p.productId, optionLabel: (p: ComparedProduct) => p.name, value: ids, onValueChange: (next: string[]) => onChosenChange(next), maxChosen: 6,
      supportingText: "Up to six. All charts have the same scale.", modifier: Modifier.widthIn({ max: 720 }),
    });
    Grid({ minColumnWidth: "min(100%, 300px)", gap: 16, modifier: Modifier.fillMaxWidth() }, () => {
      for (const { product, steps } of charts) {
        key(product.productId, () => Card({ horizontalAlignment: Alignment.Stretch }, () => {
          Text(product.name, { as: "h3", style: Typography.titleSmall });
          Text(count(product.quantity, "piece"), { as: "p", style: Typography.bodySmall, color: Colors.muted, modifier: Modifier.margin({ bottom: 12 }) });
          BarChart({ description: `Pieces of ${product.name}`, steps, size: stepSizeFor({ start: steps[0].start, end: steps[steps.length - 1].end }), valueText: (value) => count(value, "piece"), sideText: number, largest, height: 110, state });
        }));
      }
    });
  });
};
