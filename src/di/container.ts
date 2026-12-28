import { createStoredChanges } from "../data/changes-store.ts";
import { DemoNetwork } from "../data/demo-network.ts";
import { createDemoOrders } from "../data/demo-orders.ts";
import { createDemoProducts } from "../data/demo-products.ts";
import { DemoShops } from "../data/demo-shops.ts";
import { createDeviceClock } from "../data/device-clock.ts";
import { createStoredSettings } from "../data/stored-settings.ts";
import { createStoredViews } from "../data/stored-views.ts";
import type { Clock, Demo, OrderRepository, ProductRepository, ViewStore } from "../domain/repositories.ts";
import { SHOP_IDS } from "../domain/shop.ts";
import { AppModel } from "../presentation/app-model.ts";

export interface Container {
  clock: Clock;
  orders: OrderRepository;
  products: ProductRepository;
  views: ViewStore;
  demo: Demo;
  app: AppModel;
}

const build = (): Container => {
  const clock = createDeviceClock();
  const network = new DemoNetwork();
  const shops = new DemoShops(createStoredChanges("two-shops"), clock);
  const views = createStoredViews(SHOP_IDS.map((shop) => `orders-${shop}`));
  const demo: Demo = {
    failNext: () => network.failNext(),
    willFail: () => network.willFail,
    setSlow: (isSlow) => { network.isSlow = isSlow; },
    startOver: async () => {
      await shops.startOver();
      views.clear();
    },
  };
  return {
    clock, demo, views, orders: createDemoOrders(shops, network, clock), products: createDemoProducts(shops, network),
    app: new AppModel(createStoredSettings(), demo),
  };
};

let container: Container | undefined;
/**
 * The one place that puts data into presentation. To use a real server, write another OrderRepository and ProductRepository and
 * name them here. Made when a page needs it, because there is no storage while building.
 */
export const services = (): Container => (container ??= build());
