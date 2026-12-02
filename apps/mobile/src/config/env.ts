import { Platform } from 'react-native';

const defaultApiUrl = Platform.select({
  android: 'http://10.0.2.2:8000',
  default: 'http://127.0.0.1:8000',
});

export const ENV = {
  API_BASE_URL: (process.env.EXPO_PUBLIC_API_URL || defaultApiUrl || 'http://127.0.0.1:8000').replace(/\/$/, ''),
  SUPABASE_URL: (process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/$/, ''),
  ENABLE_DEMO_MODE: process.env.EXPO_PUBLIC_ENABLE_DEMO_MODE === 'true',
  DEMO_EMAIL: process.env.EXPO_PUBLIC_DEMO_EMAIL || '',
  DEMO_USER_ID: process.env.EXPO_PUBLIC_DEMO_USER_ID || '',
  DEMO_PASSWORD: process.env.EXPO_PUBLIC_DEMO_PASSWORD || '',
  SOCIAL_DEMO_DOMAIN: process.env.EXPO_PUBLIC_SOCIAL_DEMO_DOMAIN || '',
  REVENUECAT_IOS_KEY: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '',
  REVENUECAT_ANDROID_KEY: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '',
} as const;
