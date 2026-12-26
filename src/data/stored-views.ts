import type { ViewStore } from "../domain/repositories.ts";

const PREFIX = "two-shops:views:";

/** Views of tables, on this device. What is in one is up to the table. */
export const createStoredViews = (storage: Storage): ViewStore => ({
  read: (table) => {
    try {
      const saved: unknown = JSON.parse(storage.getItem(PREFIX + table) ?? "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  },
  write: (table, views) => {
    try {
      storage.setItem(PREFIX + table, JSON.stringify(views));
    } catch { /* The views still count until the page is closed. */ }
  },
  clear: () => {
    for (const key of Object.keys(storage)) if (key.startsWith(PREFIX)) storage.removeItem(key);
  },
});
