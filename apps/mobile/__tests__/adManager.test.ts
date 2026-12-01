import { AdManager } from '../src/services/adManager';
import { useAuthStore } from '../src/store/authStore';

describe('AdManager clinical safety policy', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('suppresses ads on prohibited medical and emergency routes', () => {
    expect(AdManager.canDisplayAd('/emergency')).toBe(false);
    expect(AdManager.canDisplayAd('/chat/123')).toBe(false);
    expect(AdManager.canDisplayAd('/reports/[id]')).toBe(false);
    expect(AdManager.canDisplayAd('/(auth)/login')).toBe(false);
    expect(AdManager.canDisplayAd('/(auth)/onboarding')).toBe(false);
  });

  it('suppresses ads while streaming responses and for Premium users', () => {
    expect(AdManager.canDisplayAd('/(tabs)', true)).toBe(false);
    expect(AdManager.canDisplayAd('/(tabs)', false)).toBe(true);

    useAuthStore.getState().setPremiumStatus(true);
    expect(AdManager.canDisplayAd('/(tabs)', false)).toBe(false);
  });
});
