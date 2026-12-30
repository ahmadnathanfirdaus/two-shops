import { FormState, Rules, UiState, ViewModel, mutableStateOf } from "compose-typescript";
import { MAX_STOCK, penceFrom, placesIn, type CategoryPlace, type Product } from "../../domain/product.ts";
import type { ProductRepository } from "../../domain/repositories.ts";
import type { ShopId } from "../../domain/shop.ts";
import { dataOf, loadInto } from "../shared/load.ts";

export interface ProductValues {
  name: string;
  sku: string;
  categoryId: string | null;
  price: string;
  stock: number;
  reorderAt: number;
  tags: string[];
  description: string;
  isOnSale: boolean;
  picture: string | null;
}
const EMPTY: ProductValues = { name: "", sku: "", categoryId: null, price: "", stock: 0, reorderAt: 5, tags: [], description: "", isOnSale: true, picture: null };
const valuesOf = (p: Product): ProductValues => ({ name: p.name, sku: p.sku, categoryId: p.categoryId, price: (p.price / 100).toFixed(2), stock: p.stock, reorderAt: p.reorderAt, tags: [...p.tags], description: p.description, isOnSale: p.isOnSale, picture: p.picture });

export interface ProductFormModelOptions {
  /** null for a new product. */
  id: string | null;
  shop: ShopId;
  products: ProductRepository;
  /** Where to go once it is saved. */
  onSaved: (product: Product) => void;
}

export class ProductFormModel extends ViewModel {
  readonly id: string | null;
  /** What the form needs before it can show. `product` is null when there is none with this id. */
  readonly start = mutableStateOf<UiState<{ product: Product | null; places: CategoryPlace[]; tags: string[] }>>(UiState.loading);
  readonly form: FormState<ProductValues>;
  private readonly options: ProductFormModelOptions;

  constructor(options: ProductFormModelOptions) {
    super();
    this.options = options;
    this.id = options.id;
    const { products, id } = options;
    this.form = new FormState<ProductValues>({
      initial: EMPTY,
      scope: this.viewModelScope,
      rules: {
        name: [Rules.required("Give it a name."), Rules.length({ max: 60 }, "At most 60 characters fit on a label.")],
        sku: [
          Rules.required("Every product needs a number of its own."),
          Rules.pattern(/^[A-Za-z]{3}-\d{3}$/, "Three letters, a line, and three digits, such as COF-131."),
          Rules.async(async (sku, { signal }) => ((await products.isSkuTaken(sku, id, signal)) ? "Another product has this number." : null)),
        ],
        categoryId: Rules.required("Choose where it belongs."),
        price: [Rules.required("What does it cost?"), (text) => (text && penceFrom(String(text)) === null ? "Write an amount, such as 12.50." : null), (text) => (penceFrom(String(text)) === 0 ? "Nothing is free here." : null)],
        stock: Rules.range({ min: 0, max: MAX_STOCK }, `Between 0 and ${MAX_STOCK}.`),
        description: Rules.length({ max: 600 }, "At most 600 characters."),
      },
      errorSummary: (errors) => (errors.length === 1 ? "One field needs another look." : `${errors.length} fields need another look.`),
      onSubmit: (values, { signal }) => this.save(values, signal),
    });
    loadInto(this.start, this.viewModelScope, async (signal) => {
      const product = id ? await products.find(id, signal) : null;
      const shop = product?.shop ?? options.shop;
      const [categories, tags] = await Promise.all([products.categories(shop, signal), products.tags(shop, signal)]);
      if (product && !signal.aborted) this.form.reset(valuesOf(product));
      return { product, places: placesIn(categories), tags };
    });
  }

  private async save(values: ProductValues, signal: AbortSignal) {
    const { products, shop, onSaved } = this.options;
    const { name, sku, categoryId, price, stock, reorderAt, tags, description, isOnSale, picture } = values;
    const old = dataOf(this.start.value)?.product;
    const code = sku.trim().toUpperCase();
    try {
      const saved = await products.save({
        id: old?.id ?? code.toLowerCase(), shop: old?.shop ?? shop, sku: code, name: name.trim(), categoryId: categoryId!, price: penceFrom(price)!, stock, reorderAt, tags, description: description.trim(), isOnSale, picture,
      }, signal);
      if (!signal.aborted) onSaved(saved);
    } catch {
      return { errors: { "": "It could not be saved. Everything you wrote is still here, so try again." } };
    }
  }
}
