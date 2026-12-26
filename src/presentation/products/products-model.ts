import { UiState, ViewModel, mutableStateOf, type Job } from "compose-typescript";
import { dayOf } from "../../domain/calendar.ts";
import { idsBelow, stockLevel, type Category, type Product } from "../../domain/product.ts";
import type { Clock, OrderRepository, ProductRepository } from "../../domain/repositories.ts";
import { weeklySales } from "../../domain/sales.ts";
import { fits, wordsOf } from "../../domain/search.ts";
import type { ShopId } from "../../domain/shop.ts";
import type { AppModel } from "../app-model.ts";
import { loadInto, updateData } from "../shared/load.ts";

export interface ProductsModelOptions {
  shop: ShopId;
  products: ProductRepository;
  orders: OrderRepository;
  clock: Clock;
  app: AppModel;
}
export interface Shelf {
  products: Product[];
  categories: Category[];
  /** Pieces that are sold in a week. */
  weekly: ReadonlyMap<string, number>;
}
/** People press the button of a stepper several times. Only the last number is sent. */
const SAVE_AFTER = 600;

export class ProductsModel extends ViewModel {
  readonly shop: ShopId;
  readonly shelf = mutableStateOf<UiState<Shelf>>(UiState.loading);
  readonly query = mutableStateOf("");
  /** null for all of them. */
  readonly categoryId = mutableStateOf<string | null>(null);
  readonly onlyLow = mutableStateOf(false);
  private readonly options: ProductsModelOptions;
  private readonly waiting = new Map<string, { job: Job; before: number }>();

  constructor(options: ProductsModelOptions) {
    super();
    this.options = options;
    this.shop = options.shop;
    this.load();
  }

  load = (): void => {
    const { products, orders, clock, shop } = this.options;
    loadInto(this.shelf, this.viewModelScope, async (signal) => {
      const [list, categories, sold] = await Promise.all([products.list(shop, signal), products.categories(shop, signal), orders.list(shop, signal)]);
      return { products: list, categories, weekly: weeklySales(sold, dayOf(clock.now())) };
    });
  };

  shown = ({ products, categories }: Shelf): Product[] => {
    const words = wordsOf(this.query.value);
    const inside = this.categoryId.value ? idsBelow(categories, this.categoryId.value) : null;
    return products.filter((product) => (!inside || inside.has(product.categoryId)) && (!this.onlyLow.value || stockLevel(product) !== "enough") && fits(`${product.name} ${product.sku} ${product.tags.join(" ")}`, words));
  };
  clearFilters = (): void => {
    this.query.value = "";
    this.categoryId.value = null;
    this.onlyLow.value = false;
  };

  /** Shows the number at once, and sends it when nobody has changed it for a moment. */
  setStock = (product: Product, stock: number): void => {
    const waiting = this.waiting.get(product.id);
    const before = waiting?.before ?? product.stock;
    waiting?.job.cancel();
    this.show(product.id, stock);
    const job = this.viewModelScope.launch(async (signal) => {
      await new Promise((resolve) => setTimeout(resolve, SAVE_AFTER));
      if (!signal.aborted) await this.save(product, stock, before);
    });
    this.waiting.set(product.id, { job, before });
  };
  /** Not with the signal of the page: somebody who leaves right after a change still means it. */
  private async save(product: Product, stock: number, before: number): Promise<void> {
    this.waiting.delete(product.id);
    const { products, app } = this.options;
    try {
      await products.setStock(product.id, stock, new AbortController().signal);
    } catch {
      this.show(product.id, before);
      app.messages.show({ text: `The stock of ${product.name} was not saved.`, action: { label: "Try again", onClick: () => this.setStock({ ...product, stock: before }, stock) }, dismissLabel: "Close" });
    }
  }
  private show(id: string, stock: number): void {
    updateData(this.shelf, (shelf) => ({ ...shelf, products: shelf.products.map((p) => (p.id === id ? { ...p, stock } : p)) }));
  }
  /** What was still waiting is sent now. */
  protected override onCleared(): void {
    const { products } = this.options;
    const shelf = this.shelf.value;
    if (shelf.status !== "success") return;
    for (const id of this.waiting.keys()) {
      const product = shelf.data.products.find((p) => p.id === id);
      if (product) products.setStock(id, product.stock, new AbortController().signal).catch(() => {});
    }
  }
}
