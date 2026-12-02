import { ENV } from '../config/env';
import { LEGAL_POLICY } from '../config/constants';

export interface ApiError {
  message: string;
  status: number;
}

class ApiClient {
  public baseUrl: string;
  public token: string | null = null;
  private unauthorizedHandler?: () => void;

  constructor(baseUrl: string = ENV.API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  setUnauthorizedHandler(handler: () => void) {
    this.unauthorizedHandler = handler;
  }

  triggerUnauthorized() {
    this.unauthorizedHandler?.();
  }

  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeoutMs: number
  ): Promise<Response> {
    if (typeof AbortController === 'undefined') {
      return fetch(url, options);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, {
        ...options,
        signal: options.signal || controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  public async request<T>(
    endpoint: string,
    options: RequestInit = {},
    timeoutMs: number = 25000
  ): Promise<T> {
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
      const response = await this.fetchWithTimeout(
        url,
        {
          ...options,
          headers,
        },
        timeoutMs
      );

      if (!response.ok) {
        let errorDetail = `Request failed (${response.status})`;
        try {
          const errData = await response.json();
          if (typeof errData?.detail === 'string') {
            errorDetail = errData.detail;
          } else if (Array.isArray(errData?.detail) && errData.detail[0]?.msg) {
            errorDetail = errData.detail[0].msg;
          }
        } catch (parseErr) {
          if (__DEV__) {
            console.warn(`Non-JSON error body from ${endpoint}`, parseErr);
          }
        }
        const isAuthMutation =
          endpoint.startsWith('/v1/auth/login') ||
          endpoint.startsWith('/v1/auth/change-password') ||
          endpoint.startsWith('/v1/auth/reset-password');
        if (response.status === 401 && this.token && !isAuthMutation) {
          this.triggerUnauthorized();
        }
        throw { message: errorDetail, status: response.status } as ApiError;
      }

      if (response.status === 204) {
        return {} as T;
      }
      return (await response.json()) as T;
    } catch (error: any) {
      if (error.status !== undefined) throw error;
      if (error?.name === 'AbortError') {
        throw { message: 'Request timed out. Please verify your connection.', status: 408 } as ApiError;
      }
      throw { message: error.message || 'Network connection failed', status: 0 } as ApiError;
    }
  }

  // Authentication Endpoints
  async register(email: string, password: string, fullName?: string, locale: string = 'en') {
    return this.request<any>('/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name: fullName, locale }),
    });
  }

  async login(email: string, password: string) {
    return this.request<any>('/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async socialLogin(provider: 'google' | 'apple', email: string, fullName?: string, locale: string = 'en') {
    return this.request<any>('/v1/auth/social', {
      method: 'POST',
      body: JSON.stringify({ provider, email, full_name: fullName, locale }),
    });
  }

  async getDemoToken() {
    return this.request<any>('/v1/auth/dev-token', {
      method: 'POST',
      body: JSON.stringify({
        email: ENV.DEMO_EMAIL,
        user_id: ENV.DEMO_USER_ID,
      }),
    });
  }

  async syncUser(email?: string, locale: string = 'en') {
    return this.request<any>('/v1/auth/sync', {
      method: 'POST',
      body: JSON.stringify({ ...(email ? { email } : {}), locale }),
    });
  }

  async updateAccount(payload: { locale?: 'en' | 'fr' | 'ar'; full_name?: string }) {
    return this.request<any>('/v1/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  async forgotPassword(email: string) {
    return this.request<{ status: string; email_dispatched: boolean; message: string }>(
      '/v1/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      }
    );
  }

  async resetPassword(token: string, newPassword: string) {
    return this.request<{ status: string; message: string }>('/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password: newPassword }),
    });
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ status: string; message: string }>('/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
  }

  async createStripeCheckoutSession(plan: 'yearly' | 'monthly') {
    return this.request<{ checkout_url: string; session_id: string }>(
      '/v1/billing/checkout-session',
      {
        method: 'POST',
        body: JSON.stringify({ plan }),
      }
    );
  }

  async getConsentStatus() {
    return this.request<{
      disclaimer_accepted: boolean;
      health_data_accepted: boolean;
      tos_accepted: boolean;
      can_access_chat: boolean;
    }>('/v1/consents');
  }

  async recordConsent(
    type: 'disclaimer' | 'health_data' | 'tos',
    version: string = LEGAL_POLICY.POLICY_VERSION
  ) {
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

  // Daily Check-Ins
  async getCheckins() {
    return this.request<any>('/v1/checkins');
  }

  async saveCheckin(payload: {
    checkin_date?: string;
    energy_score: number;
    sleep_score: number;
    digestion_score: number;
    stress_score: number;
    symptoms: string[];
    notes?: string;
  }) {
    return this.request<any>('/v1/checkins', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Chat Conversations
  async getConversations() {
    return this.request<any[]>('/v1/chat/conversations');
  }

  async getConversationDetail(convId: string) {
    return this.request<any>(`/v1/chat/conversations/${convId}`);
  }

  async deleteConversation(convId: string) {
    return this.request<any>(`/v1/chat/conversations/${convId}`, {
      method: 'DELETE',
    });
  }

  // Quotas, Subscription & GDPR
  async getQuotas() {
    return this.request<any>('/v1/me/quotas');
  }

  async upgradeDemo(plan: 'yearly' | 'monthly' = 'yearly') {
    return this.request<any>('/v1/me/upgrade-demo', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
  }

  async exportData() {
    return this.request<any>('/v1/me/export');
  }

  async deleteAccount() {
    return this.request<any>('/v1/me', {
      method: 'DELETE',
    });
  }

  // Lab Reports
  async getReports() {
    return this.request<any[]>('/v1/reports');
  }

  async getReportDetail(reportId: string) {
    return this.request<any>(`/v1/reports/${reportId}`);
  }

  async getReportTrends() {
    return this.request<{ markers: any[] }>('/v1/reports/trends');
  }

  async createManualReport(payload: {
    panel_name?: string;
    report_date?: string;
    raw_text?: string;
    markers?: Array<{
      marker_name: string;
      value: number;
      unit?: string;
      ref_low?: number;
      ref_high?: number;
    }>;
  }) {
    return this.request<any>('/v1/reports/manual', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async deleteReport(reportId: string) {
    return this.request<any>(`/v1/reports/${reportId}`, {
      method: 'DELETE',
    });
  }

  async uploadReport(formData: FormData) {
    const url = `${this.baseUrl}/v1/reports`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    try {
      const response = await this.fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers,
          body: formData,
        },
        45000
      );

      if (!response.ok) {
        let errorDetail = `Upload failed (${response.status})`;
        try {
          const errData = await response.json();
          if (typeof errData?.detail === 'string') {
            errorDetail = errData.detail;
          }
        } catch (parseErr) {
          if (__DEV__) {
            console.warn('Non-JSON upload error response', parseErr);
          }
        }
        if (response.status === 401 && this.token) {
          this.triggerUnauthorized();
        }
        throw { message: errorDetail, status: response.status } as ApiError;
      }

      return await response.json();
    } catch (error: any) {
      if (error.status !== undefined) throw error;
      if (error?.name === 'AbortError') {
        throw { message: 'Lab file upload timed out.', status: 408 } as ApiError;
      }
      throw { message: error.message || 'File upload failed', status: 0 } as ApiError;
    }
  }
}

export const apiClient = new ApiClient();
