import { Platform } from 'react-native';
import { apiClient } from './apiClient';
import { useAuthStore } from '../store/authStore';
import i18n, { SupportedLocale } from '../i18n';

export interface OAuthCallbackResult {
  handled: boolean;
  canAccessChat?: boolean;
  error?: string;
}

function parseParams(raw: string): Record<string, string> {
  const cleaned = raw.replace(/^[#?]/, '');
  if (!cleaned) return {};
  const out: Record<string, string> = {};
  for (const part of cleaned.split('&')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = decodeURIComponent(part.slice(0, eqIdx));
    const val = decodeURIComponent(part.slice(eqIdx + 1).replace(/\+/g, ' '));
    out[key] = val;
  }
  return out;
}

function decodeJwtClaims(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    if (typeof atob !== 'function') return null;
    const decoded = atob(base64 + pad);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export async function consumeOAuthCallbackUrl(url: string | null | undefined): Promise<OAuthCallbackResult> {
  if (!url) return { handled: false };

  const hashIdx = url.indexOf('#');
  const queryIdx = url.indexOf('?');
  const hashParams = hashIdx !== -1 ? parseParams(url.slice(hashIdx + 1)) : {};
  const queryPart =
    queryIdx !== -1
      ? url.slice(queryIdx + 1, hashIdx !== -1 && hashIdx > queryIdx ? hashIdx : undefined)
      : '';
  const queryParams = queryPart ? parseParams(queryPart) : {};

  const oauthErr = hashParams.error_description || queryParams.error_description || hashParams.error || queryParams.error;
  if (oauthErr) {
    return { handled: true, error: oauthErr };
  }

  const accessToken = hashParams.access_token || queryParams.access_token;
  if (!accessToken) {
    return { handled: false };
  }

  const claims = decodeJwtClaims(accessToken);
  const email = claims?.email as string | undefined;
  const loc = ((i18n.language as SupportedLocale) || 'en');

  apiClient.setToken(accessToken);
  const synced = await apiClient.syncUser(email, loc);

  useAuthStore.getState().setAuthSession({
    token: accessToken,
    userId: String(synced.user.id),
    email: synced.user.email,
    fullName: synced.user.full_name,
    locale: synced.user.locale || loc,
    isPremium: Boolean(synced.user.is_premium),
    disclaimerAccepted: Boolean(synced.consents?.disclaimer_accepted),
    healthDataAccepted: Boolean(synced.consents?.health_data_accepted),
    canAccessChat: Boolean(synced.consents?.can_access_chat),
  });

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history?.replaceState) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  return {
    handled: true,
    canAccessChat: Boolean(synced.consents?.can_access_chat),
  };
}
