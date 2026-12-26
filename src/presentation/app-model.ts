import { mutableStateOf, SnackbarHostState } from "compose-typescript";
import type { Order } from "../domain/order.ts";
import type { Demo } from "../domain/repositories.ts";
import type { Density, Settings, SettingsStore, TextSize } from "../domain/settings.ts";
import type { ShopId } from "../domain/shop.ts";

/** What stays while pages come and go: the shop, how the person likes to work, and the message at the bottom. */
export class AppModel {
  readonly messages = new SnackbarHostState();
  /** Until the code from the message was typed in. See the page with the settings. */
  readonly isLocked = mutableStateOf(false);
  private readonly settings;
  private readonly orderListeners = new Set<(orders: readonly Order[]) => void>();
  private readonly store: SettingsStore;
  private readonly demo: Demo;

  constructor(store: SettingsStore, demo: Demo) {
    this.store = store;
    this.demo = demo;
    this.settings = mutableStateOf<Settings>(store.read());
    demo.setSlow(this.settings.value.isSlowNetwork);
  }

  get shop(): ShopId { return this.settings.value.shop; }
  get density(): Density { return this.settings.value.density; }
  get textSize(): TextSize { return this.settings.value.textSize; }
  get hasShortcuts(): boolean { return this.settings.value.hasShortcuts; }
  get isSlowNetwork(): boolean { return this.settings.value.isSlowNetwork; }

  setShop = (shop: ShopId): void => this.change({ shop });
  setDensity = (density: Density): void => this.change({ density });
  setTextSize = (textSize: TextSize): void => this.change({ textSize });
  setShortcuts = (hasShortcuts: boolean): void => this.change({ hasShortcuts });
  setSlowNetwork = (isSlowNetwork: boolean): void => {
    this.demo.setSlow(isSlowNetwork);
    this.change({ isSlowNetwork });
  };

  /** Something was done that can be taken back. The message stays until it is used or closed. */
  tellWithUndo = (text: string, undo: () => void): void =>
    this.messages.show({ text, action: { label: "Undo", onClick: undo }, dismissLabel: "Close" });

  /** The message with "Undo" can be older than the page on screen, which has to hear about it. Returns a function that stops listening. */
  onOrdersPutBack = (listener: (orders: readonly Order[]) => void): (() => void) => {
    this.orderListeners.add(listener);
    return () => void this.orderListeners.delete(listener);
  };
  tellOrdersPutBack = (orders: readonly Order[]): void => this.orderListeners.forEach((listener) => listener(orders));

  private change(change: Partial<Settings>): void {
    const next = { ...this.settings.value, ...change };
    this.settings.value = next;
    this.store.write(next);
  }
}
