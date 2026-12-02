import { Platform } from 'react-native';
import { ENV } from '../config/env';
import { apiClient } from './apiClient';

export interface NativePurchaseResult {
  status: 'purchased' | 'restored' | 'redirected' | 'unavailable';
  checkoutUrl?: string;
  isPremium?: boolean;
  message?: string;
}

interface PurchasesModuleLike {
  configure: (opts: { apiKey: string; appUserID?: string }) => void;
  getOfferings: () => Promise<any>;
  purchasePackage: (pkg: any) => Promise<{ customerInfo: any }>;
  restorePurchases: () => Promise<any>;
}

function getOptionalPurchasesSdk(): PurchasesModuleLike | null {
  try {
    // Hook populated if the EAS release bundle registers react-native-purchases globally
    const sdk = (globalThis as any).__AURA_REVENUECAT_SDK__;
    if (sdk && typeof sdk.configure === 'function') {
      return sdk as PurchasesModuleLike;
    }
    return null;
  } catch {
    return null;
  }
}

export async function startSubscriptionCheckout(
  plan: 'monthly' | 'yearly',
  userId?: string | null
): Promise<NativePurchaseResult> {
  if (Platform.OS === 'web') {
    const res = await apiClient.createStripeCheckoutSession(plan);
    if (res?.checkout_url) {
      return { status: 'redirected', checkoutUrl: res.checkout_url };
    }
    return { status: 'unavailable' };
  }

  const rcKey = Platform.OS === 'ios' ? ENV.REVENUECAT_IOS_KEY : ENV.REVENUECAT_ANDROID_KEY;
  const purchases = getOptionalPurchasesSdk();

  if (purchases && rcKey) {
    purchases.configure({ apiKey: rcKey, appUserID: userId || undefined });
    const offerings = await purchases.getOfferings();
    const available: any[] = offerings?.current?.availablePackages || [];
    const targetPkg =
      available.find((p) =>
        plan === 'yearly'
          ? String(p.packageType || p.identifier).toLowerCase().includes('annual') ||
            String(p.identifier).toLowerCase().includes('year')
          : String(p.packageType || p.identifier).toLowerCase().includes('month')
      ) || available[0];

    if (targetPkg) {
      const { customerInfo } = await purchases.purchasePackage(targetPkg);
      const activeEntitlement = Boolean(Object.keys(customerInfo?.entitlements?.active || {}).length > 0);
      return { status: 'purchased', isPremium: activeEntitlement };
    }
  }

  return {
    status: 'unavailable',
    message:
      'Store In-App Purchase requires a release build configured with EXPO_PUBLIC_REVENUECAT_* keys and react-native-purchases.',
  };
}

export async function restoreSubscriptionEntitlement(): Promise<{ isPremium: boolean }> {
  if (Platform.OS !== 'web') {
    const rcKey = Platform.OS === 'ios' ? ENV.REVENUECAT_IOS_KEY : ENV.REVENUECAT_ANDROID_KEY;
    const purchases = getOptionalPurchasesSdk();
    if (purchases && rcKey) {
      await purchases.restorePurchases().catch(() => {});
    }
  }
  const quotas = await apiClient.getQuotas();
  return { isPremium: Boolean(quotas?.is_premium) };
}
