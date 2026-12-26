import { key, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { SalesModel } from "../sales/sales-model.ts";
import { SalesScreen } from "../sales/sales-screen.ts";

export const meta = { title: "Sales" };

const SalesPage = (): void => {
  const { app, orders, clock } = services();
  const { shop } = app;
  key(shop, () => {
    const model = rememberViewModel(() => new SalesModel({ shop, orders, clock }));
    SalesScreen(model);
  });
};
export default SalesPage;
