import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from '../config/constants';

export interface StoredSession {
  token: string;
  userId: string;
  email: string;
  fullName?: string;
  locale?: 'en' | 'fr' | 'ar';
  disclaimerAccepted: boolean;
  healthDataAccepted: boolean;
  canAccessChat: boolean;
  isPremium?: boolean;
}

const LOCALE_STORAGE_KEY = 'aurahealth_locale_v1';

export function readStoredSessionSync(): StoredSession | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
      if (raw) return JSON.parse(raw) as StoredSession;
    } catch {
      return null;
    }
  }
  return null;
}

export async function readStoredSessionAsync(): Promise<StoredSession | null> {
  if (Platform.OS === 'web') {
    return readStoredSessionSync();
  }
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_SESSION);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export function writeStoredSession(session: StoredSession | null): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      if (!session) {
        window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
      } else {
        window.localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
      }
    } catch {
      // Ignore Web storage quota errors
    }
    return;
  }

  // Persist asynchronously into native Keychain / Keystore via expo-secure-store
  if (!session) {
    SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_SESSION).catch(() => {});
  } else {
    SecureStore.setItemAsync(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session)).catch(() => {});
  }
}

export function readStoredLocaleSync(): 'en' | 'fr' | 'ar' | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const val = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (val === 'en' || val === 'fr' || val === 'ar') return val;
    } catch {
      return null;
    }
  }
  return null;
}

export function persistLocalePreference(lang: 'en' | 'fr' | 'ar'): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage error
    }
    return;
  }
  SecureStore.setItemAsync(LOCALE_STORAGE_KEY, lang).catch(() => {});
}

export async function readStoredLocaleAsync(): Promise<'en' | 'fr' | 'ar' | null> {
  if (Platform.OS === 'web') return readStoredLocaleSync();
  try {
    const val = await SecureStore.getItemAsync(LOCALE_STORAGE_KEY);
    return val === 'en' || val === 'fr' || val === 'ar' ? val : null;
  } catch {
    return null;
  }
}
