/** Keeps values by name. IndexedDB takes pictures too, which are too large for localStorage. */
export interface ChangesStore {
  readAll(): Promise<Map<string, unknown>>;
  write(entries: readonly (readonly [string, unknown])[]): Promise<void>;
  clear(): Promise<void>;
}

const STORE = "changes";
const answerOf = <T>(request: IDBRequest<T>): Promise<T> => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
const doneWith = (transaction: IDBTransaction): Promise<void> => new Promise((resolve, reject) => {
  transaction.oncomplete = () => resolve();
  transaction.onerror = transaction.onabort = () => reject(transaction.error);
});

export const createMemoryChanges = (): ChangesStore => {
  const values = new Map<string, unknown>();
  return {
    readAll: async () => new Map(values),
    write: async (entries) => entries.forEach(([key, value]) => values.set(key, value)),
    clear: async () => values.clear(),
  };
};

/** Falls back to memory where the browser blocks its storage. Changes then last until the page is closed. */
export const createStoredChanges = (name: string): ChangesStore => {
  const memory = createMemoryChanges();
  const open = async (): Promise<IDBDatabase | null> => {
    try {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      return await answerOf(request);
    } catch {
      return null;
    }
  };
  let database: Promise<IDBDatabase | null> | undefined;
  const storeOf = async (mode: IDBTransactionMode): Promise<IDBObjectStore | null> => (await (database ??= open()))?.transaction(STORE, mode).objectStore(STORE) ?? null;
  return {
    readAll: async () => {
      const store = await storeOf("readonly");
      if (!store) return memory.readAll();
      const [keys, values] = await Promise.all([answerOf(store.getAllKeys()), answerOf(store.getAll())]);
      return new Map(keys.map((key, i) => [String(key), values[i] as unknown]));
    },
    write: async (entries) => {
      const store = await storeOf("readwrite");
      if (!store) return memory.write(entries);
      for (const [key, value] of entries) store.put(value, key);
      await doneWith(store.transaction);
    },
    clear: async () => {
      const store = await storeOf("readwrite");
      if (!store) return memory.clear();
      store.clear();
      await doneWith(store.transaction);
    },
  };
};
