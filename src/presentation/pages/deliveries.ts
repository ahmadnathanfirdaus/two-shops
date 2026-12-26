import { key, rememberViewModel } from "compose-typescript";
import { services } from "../../di/container.ts";
import { DeliveriesModel } from "../deliveries/deliveries-model.ts";
import { DeliveriesScreen } from "../deliveries/deliveries-screen.ts";

export const meta = { title: "Deliveries" };

const DeliveriesPage = (): void => {
  const { app, orders, clock } = services();
  const { shop } = app;
  key(shop, () => {
    const model = rememberViewModel(() => new DeliveriesModel({ shop, orders, clock, app }));
    DeliveriesScreen(model);
  });
};
export default DeliveriesPage;
