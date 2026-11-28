import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

// zustand `persist` storage backed by the iOS Keychain / Android Keystore.
const secureStateStorage: StateStorage = {
  getItem: (name) => SecureStore.getItemAsync(name),
  setItem: (name, value) => SecureStore.setItemAsync(name, value),
  removeItem: (name) => SecureStore.deleteItemAsync(name),
};

export const secureJSONStorage = createJSONStorage(() => secureStateStorage);

/** How long a frequently-changing store waits before writing to secure storage */
const WRITE_DELAY_MS = 2000;

/**
 * Secure storage for stores that change often (the player saves the narrated paragraph every few
 * seconds while playing). Keychain/Keystore writes are encrypted and slow, so writes are batched:
 * the latest value is written WRITE_DELAY_MS after the last change, skipped when nothing changed,
 * and flushed straight away when the app leaves the foreground so nothing is lost.
 * Not for sign-in tokens, which must be written immediately.
 */
function batchedStateStorage(storage: StateStorage): StateStorage {
  const pending = new Map<string, string>();
  const written = new Map<string, string>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const flush = async (name: string) => {
    clearTimeout(timers.get(name));
    timers.delete(name);
    const value = pending.get(name);
    pending.delete(name);
    if (value === undefined || value === written.get(name)) return;
    written.set(name, value);
    await storage.setItem(name, value);
  };

  AppState.addEventListener('change', (state) => {
    if (state !== 'active') for (const name of [...pending.keys()]) void flush(name);
  });

  return {
    getItem: async (name) => {
      const value = pending.get(name) ?? (await storage.getItem(name));
      if (value !== null && !pending.has(name)) written.set(name, value);
      return value;
    },
    setItem: (name, value) => {
      pending.set(name, value);
      clearTimeout(timers.get(name));
      timers.set(
        name,
        setTimeout(() => void flush(name), WRITE_DELAY_MS)
      );
    },
    removeItem: async (name) => {
      clearTimeout(timers.get(name));
      timers.delete(name);
      pending.delete(name);
      written.delete(name);
      await storage.removeItem(name);
    },
  };
}

export const batchedSecureJSONStorage = createJSONStorage(() =>
  batchedStateStorage(secureStateStorage)
);
