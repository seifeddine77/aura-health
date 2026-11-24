import { create } from 'zustand';
import { apiClient } from '../services/apiClient';

interface AuthState {
  token: string | null;
  userId: string | null;
  email: string | null;
  isAuthenticated: boolean;
  disclaimerAccepted: boolean;
  healthDataAccepted: boolean;
  canAccessChat: boolean;
  isLoading: boolean;
  error: string | null;

  setAuthToken: (token: string, userId: string, email: string) => void;
  syncUserSession: () => Promise<void>;
  acceptDisclaimer: () => Promise<void>;
  acceptHealthDataConsent: () => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  userId: null,
  email: null,
  isAuthenticated: false,
  disclaimerAccepted: false,
  healthDataAccepted: false,
  canAccessChat: false,
  isLoading: false,
  error: null,

  setAuthToken: (token: string, userId: string, email: string) => {
    apiClient.setToken(token);
    set({ token, userId, email, isAuthenticated: true });
  },

  syncUserSession: async () => {
    const { email } = get();
    if (!email) return;

    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.syncUser(email);
      set({
        disclaimerAccepted: response.consents.disclaimer_accepted,
        healthDataAccepted: response.consents.health_data_accepted,
        canAccessChat: response.consents.can_access_chat,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  acceptDisclaimer: async () => {
    set({ isLoading: true });
    try {
      await apiClient.recordConsent('disclaimer', '1.0');
      const status = await apiClient.getConsentStatus();
      set({
        disclaimerAccepted: status.disclaimer_accepted,
        canAccessChat: status.can_access_chat,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  acceptHealthDataConsent: async () => {
    set({ isLoading: true });
    try {
      await apiClient.recordConsent('health_data', '1.0');
      const status = await apiClient.getConsentStatus();
      set({
        healthDataAccepted: status.health_data_accepted,
        canAccessChat: status.can_access_chat,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  logout: () => {
    apiClient.setToken(null);
    set({
      token: null,
      userId: null,
      email: null,
      isAuthenticated: false,
      disclaimerAccepted: false,
      healthDataAccepted: false,
      canAccessChat: false,
    });
  },
}));
