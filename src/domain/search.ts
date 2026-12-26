import type { Order } from "./order.ts";
import type { Product } from "./product.ts";

export interface SearchHits {
  orders: readonly Order[];
  products: readonly Product[];
}
/** Without accents and capitals, so "jose" finds José. */
export const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const wordsOf = (query: string): string[] => plain(query).split(/\s+/).filter(Boolean);
/** Every word has to be somewhere, in any order. */
export const fits = (text: string, words: readonly string[]): boolean => {
  const where = plain(text);
  return words.every((word) => where.includes(word));
};

/** The newest orders first. A number without its letter is enough. */
export const findEverywhere = (query: string, orders: readonly Order[], products: readonly Product[], limit = 5): SearchHits => {
  const words = wordsOf(query);
  if (!words.length) return { orders: [], products: [] };
  const found: Order[] = [];
  for (let i = orders.length - 1; i >= 0 && found.length < limit; i--) {
    const { number, customer } = orders[i];
    if (fits(`${number} ${customer.name} ${customer.town}`, words)) found.push(orders[i]);
  }
  return { orders: found, products: products.filter((p) => fits(`${p.name} ${p.sku}`, words)).slice(0, limit) };
};
