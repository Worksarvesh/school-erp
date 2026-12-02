import { Platform } from 'react-native';
import * as FS from 'expo-file-system/legacy';

/**
 * Small key-value storage for non-secret app data (theme, on-device module data).
 * Web: localStorage. Native: one JSON file per key in the app's document directory.
 * Tokens never go here; they stay in SecureStorage (@school-erp/mobile-core).
 */
const safeKey = (key: string) => key.replace(/[^A-Za-z0-9_.-]/g, '_');
const fileOf = (key: string) => `${FS.documentDirectory ?? ''}kv_${safeKey(key)}.json`;

export const kv = {
  async get(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        return globalThis.localStorage?.getItem(key) ?? null;
      }
      const path = fileOf(key);
      const info = await FS.getInfoAsync(path);
      return info.exists ? await FS.readAsStringAsync(path) : null;
    } catch {
      return null;
    }
  },

  async set(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        globalThis.localStorage?.setItem(key, value);
        return;
      }
      await FS.writeAsStringAsync(fileOf(key), value);
    } catch {
      // Storage full or unavailable: the app keeps working from memory.
    }
  },

  async remove(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      await FS.deleteAsync(fileOf(key), { idempotent: true });
    } catch {
      // ignore
    }
  },
};

export async function getJson<T>(key: string): Promise<T | null> {
  const raw = await kv.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export const setJson = (key: string, value: unknown) => kv.set(key, JSON.stringify(value));
