import { key, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { OrdersModel } from "../orders/orders-model.ts";
import { OrdersScreen } from "../orders/orders-screen.ts";

export const meta = { title: "Orders" };

const OrdersPage = (): void => {
  const { app, orders, views, clock } = services();
  const { shop } = app;
  key(shop, () => {
    const model = rememberViewModel(() => new OrdersModel({ shop, orders, views, clock, app }));
    OrdersScreen({ model, app });
  });
};
export default OrdersPage;
