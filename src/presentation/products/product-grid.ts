import { Alignment, Column, Element, Grid, Image, Link, Modifier, Row, key } from "compose-typescript";
import { Card, Colors, Shapes, Text, Typography } from "compose-typescript/ui";
import type { Product } from "../../domain/product.ts";
import { productHref } from "../layout/places.ts";
import { money } from "../shared/format.ts";
import { StockField, StockNote } from "./stock-field.ts";

/** The color behind the drawings, so a square one fills the wider place. */
const picture = Modifier.fillMaxWidth().aspectRatio(4 / 3).background("#d6dce1");

export type OnStock = (product: Product, stock: number) => void;

const ProductCard = ({ product, onStock }: { product: Product; onStock: OnStock }): void => {
  Card({ as: "li", contentPadding: 0, horizontalAlignment: Alignment.Stretch, modifier: Modifier.clip(Shapes.medium) }, () => {
    if (product.picture) Image({ src: product.picture, contentDescription: "", width: 320, height: 240, contentScale: "contain", modifier: picture });
    else Element("div", { modifier: picture });
    Column({ modifier: Modifier.padding(12).weight(1).css({ gap: "8px" }), horizontalAlignment: Alignment.Stretch }, () => {
      Link({ href: productHref(product.id), modifier: Modifier.color(Colors.onSurface) }, () => Text(product.name, { as: "h2", style: Typography.titleSmall }));
      Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.margin({ top: "auto" }).css({ gap: "2px 12px", "justify-content": "space-between" }) }, () => {
        Text(money(product.price));
        StockNote(product);
      });
      StockField({ product, onChange: onStock, fill: true });
    });
  });
};

export const ProductGrid = ({ products, onStock }: { products: readonly Product[]; onStock: OnStock }): void => {
  Grid({ as: "ul", minColumnWidth: 154, gap: 12, modifier: Modifier.fillMaxWidth().margin(0).padding(0).css({ "list-style": "none" }) }, () => {
    for (const product of products) key(product.id, () => ProductCard({ product, onStock }));
  });
};
