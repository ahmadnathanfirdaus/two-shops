import { Column, Element, Modifier, Row, key, publicUrl } from "compose-typescript";
import { QrCode } from "compose-typescript/qr";
import { Text, Typography } from "compose-typescript/ui";
import { orderTotal, type Order } from "../../domain/order.ts";
import { SHOPS } from "../../domain/shop.ts";
import { orderHref } from "../layout/places.ts";
import { dayFull, money, span } from "../shared/format.ts";
import { ShopTheme } from "../theme/shop-theme.ts";
import { METHOD_NAMES } from "./order-status.ts";

/** What the code says: the address of the order, so any phone can open it. */
export const slipAddress = (number: string): string => new URL(publicUrl(orderHref(number)), location.href).href;

const PAPER_LINE = "#8a8f94";
const cell = Modifier.padding({ vertical: 6 }).css({ "border-bottom": `1px solid ${PAPER_LINE}`, "text-align": "start", "vertical-align": "top" });

/** One sheet of paper: what goes into the box, and where the box goes. Always black on white, because paper is. */
export const Slip = (order: Order): void => {
  const { customer, delivery, lines, number, shop } = order;
  const { name, address, phone } = SHOPS[shop];
  ShopTheme({ shop }, () => {
    Element("article", {
      modifier: Modifier.attr("data-slip", "").semantics(`Slip of ${number}`).background("#fff").color("#111").padding(32).css({ width: "min(100%, 640px)", "box-sizing": "border-box", "color-scheme": "light" }),
    }, () => {
      Row({ modifier: Modifier.css({ gap: "16px", "justify-content": "space-between" }) }, () => {
        Column(() => {
          Text(name, { as: "p", style: Typography.title });
          Text(`${address}, ${phone}`, { as: "p", style: Typography.bodySmall });
          Text(number, { as: "h2", style: Typography.headline, modifier: Modifier.margin({ top: 20 }) });
        });
        QrCode({ text: slipAddress(number), contentDescription: `Code that opens the order ${number}`, quietZone: 0, modifier: Modifier.width(112).css({ "flex-shrink": "0" }) });
      });
      Row({ wrap: true, modifier: Modifier.margin({ vertical: 20 }).css({ gap: "16px 40px" }) }, () => {
        Column(() => {
          Text(delivery.method === "collect" ? "For" : "To", { style: Typography.labelSmall });
          Text(customer.name, { fontWeight: 600 });
          if (delivery.method !== "collect" && customer.address) Text(`${customer.address}, ${customer.town}`);
          if (customer.phone) Text(customer.phone);
        });
        Column(() => {
          Text(METHOD_NAMES[delivery.method], { style: Typography.labelSmall });
          Text(dayFull(delivery.day), { fontWeight: 600 });
          Text(span(delivery.from, delivery.to));
        });
      });
      Element("table", { modifier: Modifier.fillMaxWidth().css({ "border-collapse": "collapse" }) }, () => {
        Element("thead", {}, () => Element("tr", {}, () => {
          for (const head of ["Item", "Pieces", "In the box"]) key(head, () => Element("th", { modifier: cell, attrs: { scope: "col" } }, () => Text(head, { style: Typography.labelSmall })));
        }));
        Element("tbody", {}, () => {
          for (const line of lines) {
            key(line.productId, () => Element("tr", {}, () => {
              Element("td", { modifier: cell }, () => Text(line.name));
              Element("td", { modifier: cell }, () => Text(line.quantity, { fontWeight: 600 }));
              Element("td", { modifier: cell }, () => Element("span", { modifier: Modifier.size(16).border(1, "#111").css({ display: "inline-block", "vertical-align": "middle" }) }));
            }));
          }
        });
      });
      for (const [i, event] of order.events.entries()) {
        if (event.type === "note") key(i, () => Text(event.text, { as: "p", modifier: Modifier.margin({ top: 12 }) }));
      }
      Text(`Total ${money(orderTotal(order))}. Thank you!`, { as: "p", modifier: Modifier.margin({ top: 20 }) });
    });
  });
};
