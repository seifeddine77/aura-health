import { Platform } from 'react-native';

// Use local host for web/iOS, or 10.0.2.2 for Android emulator
const DEFAULT_API_BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8000',
  default: 'http://localhost:8000',
});

export interface ApiError {
  message: string;
  status: number;
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = DEFAULT_API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        let errorDetail = 'Request failed';
        try {
          const errData = await response.json();
          errorDetail = errData.detail || errorDetail;
        } catch {}
        throw { message: errorDetail, status: response.status } as ApiError;
      }

      return (await response.json()) as T;
    } catch (error: any) {
      if (error.status) throw error;
      throw { message: error.message || 'Network connection failed', status: 0 } as ApiError;
    }
  }

  // Auth & Consents
  async syncUser(email: string, locale: string = 'en') {
    return this.request<any>('/v1/auth/sync', {
      method: 'POST',
      body: JSON.stringify({ email, locale }),
    });
  }

  async getConsentStatus() {
    return this.request<{
      disclaimer_accepted: boolean;
      health_data_accepted: boolean;
      tos_accepted: boolean;
      can_access_chat: boolean;
    }>('/v1/consents');
  }

  async recordConsent(type: 'disclaimer' | 'health_data' | 'tos', version: string = '1.0') {
    return this.request<any>('/v1/consents', {
      method: 'POST',
      body: JSON.stringify({ type, version }),
    });
  }

  // Health Profile
  async getProfile() {
    return this.request<any>('/v1/profile');
  }

  async saveProfile(profileData: any) {
    return this.request<any>('/v1/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  async patchProfile(partialData: any) {
    return this.request<any>('/v1/profile', {
      method: 'PATCH',
      body: JSON.stringify(partialData),
    });
  }

  // Quotas & GDPR
  async getQuotas() {
    return this.request<any>('/v1/me/quotas');
  }

  async exportData() {
    return this.request<any>('/v1/me/export');
  }

  async deleteAccount() {
    return this.request<any>('/v1/me', {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient();
