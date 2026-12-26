import { DisposableEffect, key, rememberQuery, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { shopOfNumber } from "../../domain/shop.ts";
import { OrderModel } from "../orders/order-model.ts";
import { OrderScreen } from "../orders/order-screen.ts";

export const meta = { title: "Order" };

/** The number is in the query and not in the path, so a host for files has this address too. */
const OrderPage = (): void => {
  const { app, orders, clock } = services();
  const number = (rememberQuery("number") ?? "").toUpperCase();
  // Whoever comes from a link or from a slip may be in the other shop.
  const shop = shopOfNumber(number);
  DisposableEffect(number, () => { if (shop) app.setShop(shop); });
  key(number, () => {
    const model = rememberViewModel(() => new OrderModel({ number, orders, clock, app }));
    OrderScreen({ model, app });
  });
};
export default OrderPage;
