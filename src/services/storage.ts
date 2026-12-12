import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const memoryFallback = new Map<string, string>();

/**
 * Cross-platform secure key-value storage adapter.
 * - iOS / Android: Encrypted OS Keychain / Keystore via `expo-secure-store`.
 * - Web: Browser `localStorage` with SSR/private-mode memory fallback.
 */
export const AuthStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key);
        }
      } catch {
        return memoryFallback.get(key) ?? null;
      }
      return memoryFallback.get(key) ?? null;
    }

    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    memoryFallback.set(key, value);

    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value);
        }
      } catch {
        // Memory fallback already updated
      }
      return;
    }

    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Memory fallback already updated
    }
  },

  async removeItem(key: string): Promise<void> {
    memoryFallback.delete(key);

    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key);
        }
      } catch {
        // Ignore storage errors on cleanup
      }
      return;
    }

    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Ignore storage errors on cleanup
    }
  },
};
