import { useAuthStore } from '../src/store/authStore';
import { ENV } from '../src/config/env';

describe('useAuthStore production defaults and session lifecycle', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('starts cleanly unauthenticated with demo mode disabled by default', () => {
    const state = useAuthStore.getState();
    expect(ENV.ENABLE_DEMO_MODE).toBe(false);
    expect(state.isAuthenticated).toBe(false);
    expect(state.token).toBeNull();
    expect(state.canAccessChat).toBe(false);
  });

  it('blocks demo sign-in when ENABLE_DEMO_MODE is false', async () => {
    const ok = await useAuthStore.getState().loginAsDemoPatient();
    expect(ok).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('stores authenticated session and resets cleanly on logout', () => {
    useAuthStore.getState().setAuthSession({
      token: 'jwt-test-token',
      userId: 'user-123',
      email: 'patient@example.com',
      fullName: 'Patient Test',
      disclaimerAccepted: true,
      healthDataAccepted: true,
      canAccessChat: true,
      isPremium: false,
    });

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().canAccessChat).toBe(true);

    useAuthStore.getState().logout();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().email).toBeNull();
  });
});
