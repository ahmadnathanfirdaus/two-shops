import type { ShopId } from "./shop.ts";

export interface Category {
  id: string;
  name: string;
  children?: readonly Category[];
}
export interface Product {
  id: string;
  shop: ShopId;
  /** Unique in both shops. */
  sku: string;
  name: string;
  categoryId: string;
  /** In pence. */
  price: number;
  stock: number;
  /** Time to order more once there are this many left. */
  reorderAt: number;
  tags: readonly string[];
  description: string;
  isOnSale: boolean;
  /** Address of the picture, or null. */
  picture: string | null;
}

export type StockLevel = "none" | "low" | "enough";
export const stockLevel = ({ stock, reorderAt }: Pick<Product, "stock" | "reorderAt">): StockLevel => (stock <= 0 ? "none" : stock <= reorderAt ? "low" : "enough");
export const MAX_STOCK = 9999;
export const validStock = (stock: number): number => Math.max(0, Math.min(MAX_STOCK, Math.round(stock) || 0));

/** How many days the stock lasts when it goes on selling like in the last weeks. null when nothing was sold. */
export const daysLeft = (stock: number, soldPerWeek: number): number | null => (soldPerWeek > 0 ? Math.floor((stock / soldPerWeek) * 7) : null);

/** A category and everything below it. */
export const idsBelow = (categories: readonly Category[], id: string): Set<string> => {
  const collect = (category: Category): string[] => [category.id, ...(category.children ?? []).flatMap(collect)];
  const find = (list: readonly Category[]): Category | undefined => {
    for (const category of list) {
      const found = category.id === id ? category : find(category.children ?? []);
      if (found) return found;
    }
  };
  const start = find(categories);
  return new Set(start ? collect(start) : []);
};
export interface CategoryPlace {
  id: string;
  name: string;
  /** The names above it. */
  above: readonly string[];
}
/** The ones that products can be in: those without others below them. */
export const placesIn = (categories: readonly Category[], above: readonly string[] = []): CategoryPlace[] =>
  categories.flatMap((c) => (c.children?.length ? placesIn(c.children, [...above, c.name]) : [{ id: c.id, name: c.name, above }]));

/** "12.50" or "12,5" in pence, or null when it is not an amount. */
export const penceFrom = (text: string): number | null => {
  const clean = text.trim().replace(/^£\s*/, "").replace(",", ".");
  return /^\d{1,5}(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null;
};
