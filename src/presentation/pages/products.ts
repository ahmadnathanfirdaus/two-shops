import { key, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { ProductsModel } from "../products/products-model.ts";
import { ProductsScreen } from "../products/products-screen.ts";

export const meta = { title: "Products" };

const ProductsPage = (): void => {
  const { app, products, orders, clock } = services();
  const { shop } = app;
  key(shop, () => {
    const model = rememberViewModel(() => new ProductsModel({ shop, products, orders, clock, app }));
    ProductsScreen({ model, app });
  });
};
export default ProductsPage;
