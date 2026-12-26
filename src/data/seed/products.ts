import type { Product } from "../../domain/product.ts";
import type { ShopId } from "../../domain/shop.ts";
import { CATALOGUE } from "./catalogue.ts";
import { drawPicture } from "./pictures.ts";
import { randomFrom } from "./random.ts";

/** Pieces that an average week takes of something with the weight 1. */
const PER_WEEK = { coffee: 0.95, plants: 0.55 };

/** Every product with a stock that fits how it sells. A few are low, because somebody has to order them. */
export const makeProducts = (shop: ShopId): Product[] =>
  CATALOGUE[shop].map(({ sku, name, category, price, weight, tags, text, drawing }) => {
    const random = randomFrom(`stock ${sku}`);
    const weekly = Math.max(1, weight * PER_WEEK[shop]);
    const reorderAt = Math.max(2, Math.ceil(weekly * 1.5));
    const roll = random.next();
    const stock = roll < 0.06 ? 0 : roll < 0.27 ? random.between(1, reorderAt) : Math.ceil(reorderAt * (1.2 + random.next() * 4));
    return { id: sku.toLowerCase(), shop, sku, name, categoryId: category, price, stock, reorderAt, tags, description: text, isOnSale: true, picture: drawPicture(drawing) };
  });
