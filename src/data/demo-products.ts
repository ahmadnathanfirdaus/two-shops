import { validStock } from "../domain/product.ts";
import type { ProductRepository } from "../domain/repositories.ts";
import type { DemoNetwork } from "./demo-network.ts";
import type { DemoShops } from "./demo-shops.ts";

export const createDemoProducts = (shops: DemoShops, network: DemoNetwork): ProductRepository => ({
  list: (shop, signal) => network.request(signal, async () => (await shops.allProducts()).filter((product) => product.shop === shop)),
  find: (id, signal) => network.request(signal, () => shops.product(id)),
  categories: (shop, signal) => network.request(signal, async () => [...(await import("./seed/catalogue.ts")).CATEGORIES[shop]]),
  tags: (shop, signal) => network.request(signal, async () => (await import("./seed/catalogue.ts")).tagsOf(shop)),
  setStock: (id, stock, signal) => network.request(signal, async () => {
    const product = await shops.product(id);
    if (!product) throw new Error(`There is no product ${id}.`);
    const next = { ...product, stock: validStock(stock) };
    await shops.saveProduct(next);
    return next;
  }),
  save: (product, signal) => network.request(signal, async () => {
    await shops.saveProduct(product);
    return product;
  }),
  isSkuTaken: (sku, exceptId, signal) => network.request(signal, async () => (await shops.allProducts()).some((p) => p.id !== exceptId && p.sku.toUpperCase() === sku.trim().toUpperCase())),
});
