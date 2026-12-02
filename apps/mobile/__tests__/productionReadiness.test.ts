import { apiClient } from '../src/services/apiClient';
import { useAuthStore } from '../src/store/authStore';
import { STORAGE_KEYS } from '../src/config/constants';
import { consumeOAuthCallbackUrl } from '../src/services/oauthSession';
import {
  getLocalizedQuestions,
  findArchetypeBySaved,
} from '../src/features/constitutionData';

describe('production readiness helpers, OAuth, Constitution i18n, and 401 guard', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    jest.restoreAllMocks();
  });

  it('uses clean CONSTITUTION_CACHE constant and logs out when apiClient triggers 401', () => {
    expect(STORAGE_KEYS.CONSTITUTION_CACHE).toBe('aurahealth_constitution_cache_v1');

    useAuthStore.getState().setAuthSession({
      token: 'active-token',
      userId: 'user-1',
      email: 'patient@aurahealth.ai',
      disclaimerAccepted: true,
      healthDataAccepted: true,
      canAccessChat: true,
    });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    apiClient.triggerUnauthorized();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('parses OAuth errors and syncs OAuth #access_token callback URLs cleanly', async () => {
    const errRes = await consumeOAuthCallbackUrl(
      'aurahealth://auth-callback#error_description=Access%20denied'
    );
    expect(errRes).toEqual({ handled: true, error: 'Access denied' });

    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({ sub: 'oauth-uid', email: 'oauth@aurahealth.ai' })).toString('base64url');
    const fakeJwt = `${header}.${body}.sig`;

    const syncSpy = jest.spyOn(apiClient, 'syncUser').mockResolvedValue({
      user: { id: 'oauth-uid', email: 'oauth@aurahealth.ai', full_name: 'OAuth Member', locale: 'fr', is_premium: false },
      consents: { disclaimer_accepted: true, health_data_accepted: true, tos_accepted: true, can_access_chat: true },
    });

    const okRes = await consumeOAuthCallbackUrl(
      `aurahealth://auth-callback#access_token=${fakeJwt}&token_type=bearer`
    );
    expect(syncSpy).toHaveBeenCalledWith('oauth@aurahealth.ai', expect.any(String));
    expect(okRes).toEqual({ handled: true, canAccessChat: true });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().email).toBe('oauth@aurahealth.ai');
  });

  it('localizes all 9 TCM constitution questions and archetypes across EN, FR, and AR', () => {
    const frQuestions = getLocalizedQuestions('fr');
    const arQuestions = getLocalizedQuestions('ar');
    expect(frQuestions).toHaveLength(9);
    expect(arQuestions).toHaveLength(9);
    expect(frQuestions[0].dimension).toContain('Qi Vital');
    expect(arQuestions[0].dimension).toContain('تشي');

    const archFr = findArchetypeBySaved('Spleen Qi & Mitochondrial Deficit', 'qi_deficiency', 'fr');
    const archAr = findArchetypeBySaved('Spleen Qi & Mitochondrial Deficit', 'qi_deficiency', 'ar');
    expect(archFr.title).toContain('Rate');
    expect(archAr.title).toContain('الطحال');
  });
});
