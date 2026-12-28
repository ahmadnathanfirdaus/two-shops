import { storedStateOf } from "compose-typescript/storage";
import type { ViewStore } from "../domain/repositories.ts";

/** Views of tables, on this device. What is in one is up to the table. */
export const createStoredViews = (tables: readonly string[]): ViewStore => {
  const stored = new Map(tables.map((table) => [table, storedStateOf<readonly unknown[]>(`views:${table}`, [], { oldKey: `two-shops:views:${table}` })]));
  return {
    read: (table) => stored.get(table)?.value ?? [],
    write: (table, views) => {
      const state = stored.get(table);
      if (state) state.value = views;
    },
    clear: () => stored.forEach((state) => state.clear()),
  };
};
