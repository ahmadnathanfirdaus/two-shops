import { Alignment, Column, Element, Modifier, key } from "compose-typescript";
import { rememberChartState } from "compose-typescript/charts";
import { Accordion, Card, Colors, SegmentedButton, SingleChoiceSegmentedButtonRow, SkeletonCard, Table, Text, Typography, UiStateContent } from "compose-typescript/ui";
import { addDays } from "../../domain/calendar.ts";
import { changeFrom, type SalesStep } from "../../domain/sales.ts";
import { SHOPS, SHOP_IDS } from "../../domain/shop.ts";
import { change, count, number, shortMoney, wholeMoney } from "../shared/format.ts";
import { PageFrame, Section } from "../shared/page-frame.ts";
import { PeriodButton } from "../shared/period-button.ts";
import { ShopTheme } from "../theme/shop-theme.ts";
import { BarChart, stepName } from "./bar-chart.ts";
import { ProductComparison, ProductsOverTime } from "./product-comparison.ts";
import { RANGES, type SalesModel, type SalesReport } from "./sales-model.ts";

const Headline = ({ total, yearBefore }: SalesReport): void => {
  const by = yearBefore && changeFrom(total.amount, yearBefore.amount);
  Column({ modifier: Modifier.margin({ bottom: 16 }) }, () => {
    Text(`${wholeMoney(total.amount)} from ${count(total.orders, "order")}`, { as: "p", style: Typography.title });
    Text(by === null ? "There are no orders from a year earlier to compare with." : `${change(by)} against the same days a year earlier, which had ${wholeMoney(yearBefore!.amount)}.`, { as: "p", color: Colors.muted });
  });
};

/** The same numbers as in the drawing, for people who cannot see it and for those who want to copy them. */
const NumbersTable = ({ steps, before, size }: SalesReport): void => {
  type Line = SalesStep & { before?: number };
  Accordion({ title: "The numbers as a table", contentPadding: { vertical: 8 }, colors: { border: "transparent" } }, () => {
    Table<Line>({
      caption: "Sales over time", parts: { caption: Modifier.css({ display: "none" }) }, rows: steps.map((step, i): Line => ({ ...step, before: before[i] })), rowKey: (line) => line.start,
      columns: [
        { header: { day: "Day", week: "Week", month: "Month" }[size], cell: (line) => stepName(line, size), sortBy: (line) => line.start },
        { header: "Sales", align: "end", descendingFirst: true, sortBy: (line) => line.amount, cell: (line) => wholeMoney(line.amount) },
        { header: "Orders", align: "end", descendingFirst: true, sortBy: (line) => line.orders, cell: (line) => number(line.orders) },
        ...(before.length ? [{ header: "A year earlier", align: "end" as const, cell: (line: Line) => wholeMoney(line.before ?? 0) }] : []),
      ],
    });
  });
};

/** Both shops next to each other, each in its own theme, with the same scale. */
const BothShops = ({ reports }: { reports: readonly { shop: (typeof SHOP_IDS)[number]; report: SalesReport }[] }): void => {
  const state = rememberChartState();
  const largest = Math.max(1, ...reports.flatMap(({ report }) => [...report.steps.map((step) => step.amount), ...report.before]));
  Element("div", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "16px", "grid-template-columns": "minmax(0, 1fr)" }).lg((m) => m.css({ "grid-template-columns": "minmax(0, 1fr) minmax(0, 1fr)" })) }, () => {
    for (const { shop, report } of reports) {
      key(shop, () => ShopTheme({ shop }, () => {
        Card({ as: "article", horizontalAlignment: Alignment.Stretch }, () => {
          Text(SHOPS[shop].name, { as: "h3", style: Typography.title });
          const by = report.yearBefore && changeFrom(report.total.amount, report.yearBefore.amount);
          Text(`${wholeMoney(report.total.amount)}, ${count(report.total.orders, "order")}${by === null ? "" : `, ${change(by)} in a year`}`, { as: "p", color: Colors.muted, modifier: Modifier.margin({ bottom: 16 }) });
          BarChart({ description: `Sales of ${SHOPS[shop].name}`, steps: report.steps, size: report.size, before: report.before, valueText: wholeMoney, sideText: shortMoney, largest, height: 170, state });
        });
      }));
    }
  });
};

export const SalesScreen = (model: SalesModel): void => {
  PageFrame({
    title: "Sales",
    actions: () => {
      SingleChoiceSegmentedButtonRow({ label: "Range" }, () => {
        for (const { id, label } of RANGES) key(id, () => SegmentedButton({ selected: model.rangeId === id, onClick: () => model.setRange(id), icon: () => {} }, () => Text(label)));
      });
      PeriodButton({
        label: "Other days", value: model.period.value, onChange: (next) => { if (next) model.period.value = next; }, max: model.today, min: addDays(model.today, -730),
        presets: [{ label: "This month", rangeOf: (today) => ({ start: `${today.slice(0, 8)}01` as typeof today, end: today }) }, { label: "Two years", rangeOf: (today) => ({ start: addDays(today, -729), end: today }) }],
      });
    },
  }, () => {
    UiStateContent({ state: model.sales.value, labels: { failed: "The sales could not be loaded." }, loading: () => SkeletonCard({ mediaHeight: 220, lines: 2 }) }, (sales) => {
      const own = model.ofShop(sales, model.shop);
      const report = model.report(own);
      const products = model.products(own);
      Column({ modifier: Modifier.fillMaxWidth().css({ gap: "32px" }), horizontalAlignment: Alignment.Stretch }, () => {
        Card({ horizontalAlignment: Alignment.Stretch }, () => {
          Headline(report);
          BarChart({ description: "Sales over time", steps: report.steps, size: report.size, before: report.before, valueText: wholeMoney, sideText: shortMoney, height: 240, hasOwnTable: false });
          NumbersTable(report);
        });
        Section({ title: "What sold best", note: "Against the same number of days right before." }, () => {
          if (products.length) ProductComparison(products);
          else Text("Nothing was sold on these days.", { as: "p", color: Colors.muted });
        });
        if (products.length) {
          Section({ title: "Products over time" }, () => ProductsOverTime({
            products, chosen: model.chosenProducts.value, onChosenChange: (ids) => { model.chosenProducts.value = ids; }, piecesOf: (id) => model.piecesOf(own, id),
          }));
        }
        Section({ title: "Both shops" }, () => BothShops({ reports: SHOP_IDS.map((shop) => ({ shop, report: model.report(model.ofShop(sales, shop)) })) }));
      });
    });
  });
};
