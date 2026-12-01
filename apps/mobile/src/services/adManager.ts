import { useAuthStore } from '../store/authStore';

export class AdManager {
  /**
   * Evaluates whether an ad can be displayed safely according to medical ethics and app safety policies.
   * STRICT POLICY:
   * 1. Never show ads to Premium subscribers.
   * 2. NEVER show ads on the Emergency screen or during acute symptom assessment.
   * 3. NEVER show ads while an AI medical response is streaming or being read.
   * 4. NEVER pass medical conditions, medications, or user health profile to ad networks.
   */
  static canDisplayAd(currentRoute: string, isStreamingMessage: boolean = false): boolean {
    const { isPremium } = useAuthStore.getState();
    if (isPremium) {
      return false;
    }

    const prohibitedRoutes = ['emergency', 'chat', 'reports/[id]', 'login', 'onboarding'];
    if (prohibitedRoutes.some((route) => currentRoute.includes(route))) {
      return false;
    }

    if (isStreamingMessage) {
      return false;
    }

    return true;
  }
}
