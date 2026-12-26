import { Icon, Modifier, Row } from "compose-typescript";
import { Colors, NumberStepper, Text, Typography } from "compose-typescript/ui";
import { MAX_STOCK, stockLevel, type Product } from "../../domain/product.ts";
import { Icons } from "../shared/icons.ts";

/** Counted right where it is shown, because somebody stands at the shelf with the phone in one hand. */
export const StockField = ({ product, onChange, fill }: { product: Product; onChange: (product: Product, stock: number) => void; fill?: boolean }): void => {
  NumberStepper({
    label: `Stock of ${product.name}`, hideLabel: true, value: product.stock, onValueChange: (stock) => onChange(product, stock), min: 0, max: MAX_STOCK, largeStep: 10, fill,
    decreaseLabel: `One less of ${product.name}`, increaseLabel: `One more of ${product.name}`,
  });
};

const WORDS = { none: "Sold out", low: "Order more", enough: "In stock" } as const;
export const StockNote = (product: Product): void => {
  const level = stockLevel(product);
  const color = level === "none" ? Colors.error : level === "low" ? Colors.warning : Colors.muted;
  Row({ verticalAlignment: "center", modifier: Modifier.color(color).css({ gap: "4px", "white-space": "nowrap" }) }, () => {
    if (level !== "enough") Icon(Icons.warning, { size: 16 });
    Text(product.isOnSale ? WORDS[level] : "Not on sale", { style: Typography.labelSmall });
  });
};
