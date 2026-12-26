import { Column, Element, Icon, Modifier } from "compose-typescript";
import { Button, Card, Colors, EmptyState, LinkButton, Skeleton, SkeletonCard, Text, Typography, UiStateContent } from "compose-typescript/ui";
import { dayOf } from "../../domain/calendar.ts";
import { SHOPS } from "../../domain/shop.ts";
import { countOfWork, type TodayWork } from "../../domain/today.ts";
import type { AppModel } from "../app-model.ts";
import { count, dayFull, wholeMoney } from "../shared/format.ts";
import { Icons } from "../shared/icons.ts";
import { dataOf } from "../shared/load.ts";
import { PageFrame, Section } from "../shared/page-frame.ts";
import { ShopTheme } from "../theme/shop-theme.ts";
import { LowStockTable } from "./low-stock.ts";
import { SalesTodayCard } from "./sales-today.ts";
import type { OtherShopToday, TodayModel } from "./today-model.ts";
import { WorkList } from "./work-list.ts";

const listOf = (parts: readonly string[]): string => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);
/** The state of the shop in one sentence. */
export const summaryOf = (work: TodayWork): string => {
  const { late, toPack, toHandOver } = work;
  if (!countOfWork(work)) return "Everything for today is done.";
  const parts = [late.length && `${late.length} late`, toPack.length && `${toPack.length} to pack`, toHandOver.length && `${toHandOver.length} to hand over`].filter((part) => part !== 0);
  return `${listOf(parts)}.`.replace(/^(\d+) /, (_, first: string) => (first === "1" ? "1 order " : `${first} orders `));
};

/** The other shop, in its own clothes, on the page of this one. */
const OtherShop = ({ other, onGo }: { other: OtherShopToday; onGo: () => void }): void => {
  const { name } = SHOPS[other.shop];
  ShopTheme({ shop: other.shop }, () => {
    Section({ title: `Meanwhile at ${name}` }, () => {
      Card({ horizontalAlignment: "stretch" }, () => {
        Text(`${other.toDo ? `${count(other.toDo, "order")} to do` : "Nothing to do"}, ${wholeMoney(other.sales.amount)} so far today.`, { as: "p", modifier: Modifier.margin({ bottom: 12 }) });
        Button({ onClick: onGo, leadingIcon: () => Icon(Icons.swap, { size: 18 }), modifier: Modifier.align("flex-start") }, () => Text(`Go to ${name}`));
      });
    });
  });
};

const Loading = (): void => {
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "12px" }), horizontalAlignment: "stretch" }, () => {
    SkeletonCard({ lines: 5 });
    SkeletonCard({ lines: 3 });
  });
};
const two = Modifier.fillMaxWidth().css({ display: "grid", gap: "28px 24px", "grid-template-columns": "minmax(0, 1fr)", "align-items": "start" })
  .lg((m) => m.css({ "grid-template-columns": "minmax(0, 6fr) minmax(0, 5fr)" }));
const stack = Modifier.css({ display: "grid", gap: "28px", "grid-template-columns": "minmax(0, 1fr)" });

export const TodayScreen = ({ model, app }: { model: TodayModel; app: AppModel }): void => {
  const orders = dataOf(model.orders.value);
  const lead = orders ? () => Text(summaryOf(model.workIn(orders)), { as: "p", style: Typography.bodyLarge }) : () => Skeleton({ width: 280, height: 20, modifier: Modifier.margin({ vertical: 4 }) });
  PageFrame({ title: dayFull(dayOf(model.now)), lead }, () => {
    Element("div", { modifier: two }, () => {
      Element("div", { modifier: stack }, () => {
        Section({ title: "Do first" }, () => {
          UiStateContent({ state: model.orders.value, loading: () => Loading(), labels: { failed: "The orders could not be loaded." } }, (list) => {
            const work = model.workIn(list);
            if (countOfWork(work) + work.tomorrow.length) WorkList({ work, now: model.now, onAdvance: model.advance });
            else {
              Card({ horizontalAlignment: "stretch" }, () => EmptyState({
                size: "small", icon: () => Icon(Icons.check), title: "Nothing is waiting", text: "Orders that have to leave today or tomorrow show up here.",
                actions: () => LinkButton({ href: "/orders", variant: "outlined" }, () => Text("See all orders")),
              }));
            }
          });
        });
      });
      Element("div", { modifier: stack }, () => {
        Section({ title: "Sales so far" }, () => {
          UiStateContent({ state: model.orders.value, loading: () => Loading(), labels: { failed: "The sales could not be loaded." } }, (list) => SalesTodayCard({ sales: model.salesIn(list), now: model.now }));
        });
        Section({ title: "Running out" }, () => {
          UiStateContent({ state: model.products.value, loading: () => Loading(), isEmpty: () => false, labels: { failed: "The products could not be loaded." } }, (products) => {
            const low = model.lowIn(products, orders ?? []);
            if (low.length) LowStockTable(low);
            else Text("There is enough of everything.", { as: "p", color: Colors.muted });
          });
        });
        // Only a glance: when it cannot be loaded, nothing is lost.
        const other = dataOf(model.other.value);
        if (other) OtherShop({ other, onGo: () => app.setShop(other.shop) });
      });
    });
  });
};
