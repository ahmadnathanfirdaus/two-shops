import { SHOP_IDS, type ShopId } from "./shop.ts";

export const DENSITIES = ["comfortable", "compact"] as const;
export type Density = (typeof DENSITIES)[number];
/** In percent of what the browser was set to. */
export const TEXT_SIZES = [90, 100, 112, 125, 150] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

/** What a person chose on this device. It belongs to them, and the look of a shop belongs to the shop. */
export interface Settings {
  shop: ShopId;
  density: Density;
  textSize: TextSize;
  hasShortcuts: boolean;
  isSlowNetwork: boolean;
}
export const DEFAULT_SETTINGS: Settings = { shop: "coffee", density: "comfortable", textSize: 100, hasShortcuts: true, isSlowNetwork: false };

export interface SettingsStore {
  read(): Settings;
  write(settings: Settings): void;
}
const oneOf = <T>(value: unknown, choices: readonly T[], otherwise: T): T => (choices.includes(value as T) ? (value as T) : otherwise);
/** What was stored can be old, or written by somebody else. */
export const readSettings = (stored: unknown): Settings => {
  const given = (typeof stored === "object" && stored ? stored : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    shop: oneOf(given.shop, SHOP_IDS, DEFAULT_SETTINGS.shop),
    density: oneOf(given.density, DENSITIES, DEFAULT_SETTINGS.density),
    textSize: oneOf(given.textSize, TEXT_SIZES, DEFAULT_SETTINGS.textSize),
    hasShortcuts: oneOf(given.hasShortcuts, [true, false], DEFAULT_SETTINGS.hasShortcuts),
    isSlowNetwork: oneOf(given.isSlowNetwork, [true, false], DEFAULT_SETTINGS.isSlowNetwork),
  };
};
