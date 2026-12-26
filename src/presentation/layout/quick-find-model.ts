import { ViewModel, mutableStateOf } from "compose-typescript";
import type { Order } from "../../domain/order.ts";
import type { Product } from "../../domain/product.ts";
import type { OrderRepository, ProductRepository } from "../../domain/repositories.ts";
import { findEverywhere, type SearchHits } from "../../domain/search.ts";
import { SHOP_IDS } from "../../domain/shop.ts";

const NOTHING: SearchHits = { orders: [], products: [] };

/** Looks through the orders and products of both shops. */
export class QuickFindModel extends ViewModel {
  readonly query = mutableStateOf("");
  readonly isOpen = mutableStateOf(false);
  readonly status = mutableStateOf<"idle" | "loading" | "ready" | "failed">("idle");
  readonly hits = mutableStateOf<SearchHits>(NOTHING);
  private readonly repositories: { orders: OrderRepository; products: ProductRepository };
  private known: { orders: Order[]; products: Product[] } = { orders: [], products: [] };

  constructor(repositories: { orders: OrderRepository; products: ProductRepository }) {
    super();
    this.repositories = repositories;
  }

  /** What there is can have changed since last time, so it is asked for with every opening. */
  setOpen = (isOpen: boolean): void => {
    if (isOpen === this.isOpen.value) return;
    this.isOpen.value = isOpen;
    if (isOpen) this.load();
    else this.setQuery("");
  };
  setQuery = (query: string): void => {
    this.query.value = query;
    this.hits.value = findEverywhere(query, this.known.orders, this.known.products);
  };
  load = (): void => {
    this.status.value = "loading";
    this.viewModelScope.launch(async (signal) => {
      try {
        const { orders, products } = this.repositories;
        const [orderLists, productLists] = await Promise.all([Promise.all(SHOP_IDS.map((shop) => orders.list(shop, signal))), Promise.all(SHOP_IDS.map((shop) => products.list(shop, signal)))]);
        if (signal.aborted) return;
        this.known = { orders: orderLists.flat().sort((a, b) => a.placedAt.localeCompare(b.placedAt)), products: productLists.flat() };
        this.status.value = "ready";
        this.setQuery(this.query.value);
      } catch {
        if (!signal.aborted) this.status.value = "failed";
      }
    });
  };
}
