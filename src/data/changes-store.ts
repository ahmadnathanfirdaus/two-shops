import { storedMapOf } from "compose-typescript/storage";

/** Keeps values by name. They have pictures in them, which are too large for storedStateOf(). */
export interface ChangesStore {
  readAll(): Promise<Map<string, unknown>>;
  write(entries: readonly (readonly [string, unknown])[]): Promise<void>;
  clear(): Promise<void>;
}

export const createStoredChanges = (name: string): ChangesStore => {
  const changes = storedMapOf<unknown>(name);
  return { readAll: async () => new Map(await changes.entries()), write: changes.setAll, clear: changes.clear };
};

/** For tests. */
export const createMemoryChanges = (): ChangesStore => {
  const values = new Map<string, unknown>();
  return {
    readAll: async () => new Map(values),
    write: async (entries) => entries.forEach(([key, value]) => values.set(key, value)),
    clear: async () => values.clear(),
  };
};
