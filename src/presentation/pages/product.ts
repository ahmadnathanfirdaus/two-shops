import { DisposableEffect, key, rememberQuery, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { rememberNavigate } from "../layout/navigate.ts";
import { ProductFormModel } from "../products/product-form-model.ts";
import { ProductFormScreen } from "../products/product-form-screen.ts";
import { dataOf } from "../shared/load.ts";

export const meta = { title: "Product" };

/** With ?id= an old product, and without it a new one. */
const ProductPage = (): void => {
  const { app, products } = services();
  const navigate = rememberNavigate();
  const { shop } = app;
  const id = rememberQuery("id");
  key(id ?? shop, () => {
    const model = rememberViewModel(() => new ProductFormModel({
      id, shop, products,
      onSaved: (product) => {
        app.messages.show(id ? `${product.name} is saved.` : `${product.name} is new in the shop.`);
        navigate("/products");
      },
    }));
    // Whoever comes from a link or from the search may be in the other shop.
    const own = dataOf(model.start.value)?.product?.shop;
    DisposableEffect(own, () => { if (own) app.setShop(own); });
    ProductFormScreen(model);
  });
};
export default ProductPage;
