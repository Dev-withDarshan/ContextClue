import '@testing-library/jest-dom/vitest';

// Node 26 exposes an uninitialized experimental localStorage global when
// --localstorage-file is omitted, which can shadow jsdom's Storage instance.
if (typeof window !== 'undefined' && (!window.localStorage || typeof window.localStorage.clear !== 'function')) {
  const store = new Map();
  const memoryStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key) {
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key) {
      store.delete(String(key));
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    }
  };
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: memoryStorage
  });
}
