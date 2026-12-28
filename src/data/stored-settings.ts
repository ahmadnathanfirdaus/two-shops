import { storedStateOf } from "compose-typescript/storage";
import { DEFAULT_SETTINGS, readSettings, type Settings, type SettingsStore } from "../domain/settings.ts";

/**
 * On this device only. Read before the first page is drawn, so nothing changes its look a moment later. The app keeps a copy instead of
 * following the state, because another tab may show the other shop, and must not take a form away that is not saved.
 */
export const createStoredSettings = (): SettingsStore => {
  const stored = storedStateOf<Settings>("settings", DEFAULT_SETTINGS, { schema: readSettings, oldKey: "two-shops:settings" });
  return { read: () => stored.value, write: (settings) => { stored.value = settings; } };
};
