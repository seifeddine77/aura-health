import { Platform } from 'react-native';

// Use local host for web/iOS, or 10.0.2.2 for Android emulator
const DEFAULT_API_BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8000',
  default: 'http://127.0.0.1:8000',
});

export const DEFAULT_DEV_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NzcwNjhkZS1kMjkyLTQ2NDctODA2MS03MTNmZTJjY2JlZjIiLCJlbWFpbCI6ImRlbW9AYXVyYWhlYWx0aC5haSIsInJvbGUiOiJhdXRoZW50aWNhdGVkIiwiYXVkIjoiYXV0aGVudGljYXRlZCIsImlhdCI6MTc5NTcyMDMwOCwiZXhwIjoxNzk4MzEyMzA4fQ.PzxW6MieaZcXfbAexl8BM-BPcW3p8xa0LSSiGITP3h4';

export interface ApiError {
  message: string;
  status: number;
}

class ApiClient {
  public baseUrl: string;
  public token: string | null = DEFAULT_DEV_TOKEN;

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

  // Lab Report Upload (Multipart)
  async uploadReport(formData: FormData) {
    const url = `${this.baseUrl}/v1/reports`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        let errorDetail = 'Upload failed';
        try {
          const errData = await response.json();
          errorDetail = errData.detail || errorDetail;
        } catch {}
        throw { message: errorDetail, status: response.status } as ApiError;
      }

      return await response.json();
    } catch (error: any) {
      if (error.status) throw error;
      throw { message: error.message || 'File upload failed', status: 0 } as ApiError;
    }
  }
}

export const apiClient = new ApiClient();
