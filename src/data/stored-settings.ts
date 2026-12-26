import { readSettings, type SettingsStore } from "../domain/settings.ts";

const KEY = "two-shops:settings";

/** On this device only. Read before the first page is drawn, so nothing changes its look a moment later. */
export const createStoredSettings = (storage: Storage): SettingsStore => ({
  read: () => {
    try {
      return readSettings(JSON.parse(storage.getItem(KEY) ?? "null"));
    } catch {
      return readSettings(null);
    }
  },
  write: (settings) => {
    try {
      storage.setItem(KEY, JSON.stringify(settings));
    } catch { /* The choice still counts until the page is closed. */ }
  },
});
