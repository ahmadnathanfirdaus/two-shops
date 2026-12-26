import { createMemoryChanges } from "../src/data/changes-store.ts";
import { DemoNetwork } from "../src/data/demo-network.ts";
import { createDemoOrders } from "../src/data/demo-orders.ts";
import { createDemoProducts } from "../src/data/demo-products.ts";
import { DemoShops } from "../src/data/demo-shops.ts";
import { createDeviceClock } from "../src/data/device-clock.ts";
import type { Demo } from "../src/domain/repositories.ts";
import { DEFAULT_SETTINGS, type Settings } from "../src/domain/settings.ts";
import { AppModel } from "../src/presentation/app-model.ts";

export const NOW = "2026-12-29T11:05";
/** Never aborted. */
export const alive = new AbortController().signal;

/** Both shops on a fixed day, without waiting for a network. */
export const testShops = (changes = createMemoryChanges(), now = NOW) => {
  const clock = createDeviceClock(() => new Date(`${now}:00`));
  const network = new DemoNetwork({ isInstant: true });
  const shops = new DemoShops(changes, clock);
  const demo: Demo = { failNext: () => network.failNext(), willFail: () => network.willFail, setSlow: () => {}, startOver: () => shops.startOver() };
  let settings: Settings = DEFAULT_SETTINGS;
  const app = new AppModel({ read: () => settings, write: (next) => { settings = next; } }, demo);
  return { clock, network, demo, app, orders: createDemoOrders(shops, network, clock), products: createDemoProducts(shops, network), savedSettings: () => settings };
};
