import { create } from 'zustand';
import { apiClient } from '../services/apiClient';
import { ENV } from '../config/env';
import { LEGAL_POLICY } from '../config/constants';
import i18n, { changeLanguage, SupportedLocale } from '../i18n';
import {
  StoredSession,
  readStoredSessionSync,
  readStoredSessionAsync,
  writeStoredSession,
} from '../services/secureStorage';

interface AuthState {
  token: string | null;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  isAuthenticated: boolean;
  isPremium: boolean;
  disclaimerAccepted: boolean;
  healthDataAccepted: boolean;
  canAccessChat: boolean;
  isLoading: boolean;
  error: string | null;

  clearError: () => void;
  hydrateSession: () => Promise<void>;
  setPremiumStatus: (isPremium: boolean) => void;
  setAuthSession: (payload: {
    token: string;
    userId: string;
    email: string;
    fullName?: string | null;
    locale?: SupportedLocale;
    disclaimerAccepted: boolean;
    healthDataAccepted: boolean;
    canAccessChat: boolean;
    isPremium?: boolean;
  }) => void;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (email: string, password: string, fullName?: string) => Promise<boolean>;
  loginWithSocial: (provider: 'google' | 'apple', email: string, fullName?: string) => Promise<boolean>;
  loginAsDemoPatient: () => Promise<boolean>;
  syncUserSession: () => Promise<void>;
  acceptDisclaimer: () => Promise<boolean>;
  acceptHealthDataConsent: () => Promise<boolean>;
  logout: () => void;
}

const initialStored = readStoredSessionSync();
apiClient.setToken(initialStored?.token || null);

export const useAuthStore = create<AuthState>((set, get) => ({
  token: initialStored?.token || null,
  userId: initialStored?.userId || null,
  email: initialStored?.email || null,
  fullName: initialStored?.fullName || null,
  isAuthenticated: Boolean(initialStored?.token),
  isPremium: Boolean(initialStored?.isPremium),
  disclaimerAccepted: Boolean(initialStored?.disclaimerAccepted),
  healthDataAccepted: Boolean(initialStored?.healthDataAccepted),
  canAccessChat: Boolean(initialStored?.canAccessChat),
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  hydrateSession: async () => {
    const stored = await readStoredSessionAsync();
    if (stored?.token) {
      apiClient.setToken(stored.token);
      set({
        token: stored.token,
        userId: stored.userId,
        email: stored.email,
        fullName: stored.fullName || null,
        isAuthenticated: true,
        isPremium: Boolean(stored.isPremium),
        disclaimerAccepted: Boolean(stored.disclaimerAccepted),
        healthDataAccepted: Boolean(stored.healthDataAccepted),
        canAccessChat: Boolean(stored.canAccessChat),
      });
      if (stored.locale) {
        await changeLanguage(stored.locale);
      }
    }
  },

  setPremiumStatus: (isPremium: boolean) => {
    const cur = readStoredSessionSync();
    if (cur) {
      writeStoredSession({ ...cur, isPremium });
    }
    set({ isPremium });
  },

  setAuthSession: (payload) => {
    apiClient.setToken(payload.token);
    const session: StoredSession = {
      token: payload.token,
      userId: payload.userId,
      email: payload.email,
      fullName: payload.fullName || undefined,
      locale: payload.locale,
      disclaimerAccepted: payload.disclaimerAccepted,
      healthDataAccepted: payload.healthDataAccepted,
      canAccessChat: payload.canAccessChat,
      isPremium: payload.isPremium,
    };
    writeStoredSession(session);
    if (payload.locale && (payload.locale === 'en' || payload.locale === 'fr' || payload.locale === 'ar')) {
      changeLanguage(payload.locale).catch(() => {});
    }
    set({
      token: payload.token,
      userId: payload.userId,
      email: payload.email,
      fullName: payload.fullName || null,
      isAuthenticated: true,
      isPremium: Boolean(payload.isPremium),
      disclaimerAccepted: payload.disclaimerAccepted,
      healthDataAccepted: payload.healthDataAccepted,
      canAccessChat: payload.canAccessChat,
      error: null,
    });
  },

  loginWithEmail: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.login(email.trim(), password);
      get().setAuthSession({
        token: res.access_token,
        userId: String(res.user.id),
        email: res.user.email,
        fullName: res.user.full_name,
        locale: res.user.locale,
        isPremium: Boolean(res.user.is_premium),
        disclaimerAccepted: res.consents.disclaimer_accepted,
        healthDataAccepted: res.consents.health_data_accepted,
        canAccessChat: res.consents.can_access_chat,
      });
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Invalid credentials', isLoading: false });
      return false;
    }
  },

  registerWithEmail: async (email: string, password: string, fullName?: string) => {
    set({ isLoading: true, error: null });
    try {
      const loc = (i18n.language as SupportedLocale) || 'en';
      const res = await apiClient.register(email.trim(), password, fullName?.trim(), loc);
      get().setAuthSession({
        token: res.access_token,
        userId: String(res.user.id),
        email: res.user.email,
        fullName: res.user.full_name,
        locale: res.user.locale || loc,
        isPremium: Boolean(res.user.is_premium),
        disclaimerAccepted: res.consents.disclaimer_accepted,
        healthDataAccepted: res.consents.health_data_accepted,
        canAccessChat: res.consents.can_access_chat,
      });
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Registration failed', isLoading: false });
      return false;
    }
  },

  loginWithSocial: async (provider: 'google' | 'apple', email: string, fullName?: string) => {
    set({ isLoading: true, error: null });
    try {
      const loc = (i18n.language as SupportedLocale) || 'en';
      const res = await apiClient.socialLogin(provider, email, fullName, loc);
      get().setAuthSession({
        token: res.access_token,
        userId: String(res.user.id),
        email: res.user.email,
        fullName: res.user.full_name,
        locale: res.user.locale || loc,
        isPremium: Boolean(res.user.is_premium),
        disclaimerAccepted: res.consents.disclaimer_accepted,
        healthDataAccepted: res.consents.health_data_accepted,
        canAccessChat: res.consents.can_access_chat,
      });
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Social sign-in failed', isLoading: false });
      return false;
    }
  },

  loginAsDemoPatient: async () => {
    if (!ENV.ENABLE_DEMO_MODE) {
      set({ error: 'Demo mode is disabled in this environment.' });
      return false;
    }
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.getDemoToken();
      get().setAuthSession({
        token: res.access_token,
        userId: res.user_id,
        email: res.email,
        fullName: res.user?.full_name || 'Sarah H.',
        isPremium: Boolean(res.user?.is_premium),
        disclaimerAccepted: res.consents?.disclaimer_accepted ?? true,
        healthDataAccepted: res.consents?.health_data_accepted ?? true,
        canAccessChat: res.consents?.can_access_chat ?? true,
      });
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({
        error: err.message || 'Unable to initialize demo patient session. Verify backend connection.',
        isLoading: false,
      });
      return false;
    }
  },

  syncUserSession: async () => {
    const { email, token, userId, fullName, isPremium } = get();
    if (!email || !token) return;

    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.syncUser(email);
      get().setAuthSession({
        token,
        userId: userId || String(response.user.id),
        email: response.user.email,
        fullName: response.user.full_name || fullName,
        isPremium: Boolean(response.user.is_premium ?? isPremium),
        disclaimerAccepted: response.consents.disclaimer_accepted,
        healthDataAccepted: response.consents.health_data_accepted,
        canAccessChat: response.consents.can_access_chat,
      });
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  acceptDisclaimer: async () => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.recordConsent('disclaimer', LEGAL_POLICY.POLICY_VERSION);
      await apiClient.recordConsent('tos', LEGAL_POLICY.POLICY_VERSION);
      const status = await apiClient.getConsentStatus();
      const s = get();
      if (s.token && s.userId && s.email) {
        get().setAuthSession({
          token: s.token,
          userId: s.userId,
          email: s.email,
          fullName: s.fullName,
          isPremium: s.isPremium,
          disclaimerAccepted: status.disclaimer_accepted,
          healthDataAccepted: status.health_data_accepted,
          canAccessChat: status.can_access_chat,
        });
      }
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Failed to record consent.', isLoading: false });
      return false;
    }
  },

  acceptHealthDataConsent: async () => {
    set({ isLoading: true, error: null });
    try {
      await apiClient.recordConsent('health_data', LEGAL_POLICY.POLICY_VERSION);
      const status = await apiClient.getConsentStatus();
      const s = get();
      if (s.token && s.userId && s.email) {
        get().setAuthSession({
          token: s.token,
          userId: s.userId,
          email: s.email,
          fullName: s.fullName,
          isPremium: s.isPremium,
          disclaimerAccepted: status.disclaimer_accepted,
          healthDataAccepted: status.health_data_accepted,
          canAccessChat: status.can_access_chat,
        });
      }
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Failed to record health data consent.', isLoading: false });
      return false;
    }
  },

  logout: () => {
    writeStoredSession(null);
    apiClient.setToken(null);
    set({
      token: null,
      userId: null,
      email: null,
      fullName: null,
      isAuthenticated: false,
      isPremium: false,
      disclaimerAccepted: false,
      healthDataAccepted: false,
      canAccessChat: false,
      error: null,
    });
  },
}));

apiClient.setUnauthorizedHandler(() => {
  useAuthStore.getState().logout();
});
