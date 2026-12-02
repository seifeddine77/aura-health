import React, { useEffect } from 'react';
import { Linking, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { hydrateLanguagePreference } from '../src/i18n';
import { useAuthStore } from '../src/store/authStore';
import { consumeOAuthCallbackUrl } from '../src/services/oauthSession';
import { Colors } from '../src/theme/colors';

export default function RootLayout() {
  const { t } = useTranslation();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    hydrateLanguagePreference().catch(() => {});
    useAuthStore.getState().hydrateSession().catch(() => {});

    const handleAuthRedirectUrl = async (url?: string | null) => {
      if (!active || !url) return;
      try {
        const res = await consumeOAuthCallbackUrl(url);
        if (!active || !res.handled) return;
        if (!res.error) {
          router.replace(res.canAccessChat ? '/(tabs)' : '/(auth)/onboarding');
        }
      } catch {
        // Ignore malformed deep link callbacks without crashing root navigation
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      handleAuthRedirectUrl(window.location.href);
    } else {
      Linking.getInitialURL().then(handleAuthRedirectUrl).catch(() => {});
    }

    const subscription = Linking.addEventListener('url', (event) => {
      handleAuthRedirectUrl(event.url);
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [router]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: Colors.card,
          },
          headerShadowVisible: false,
          headerTintColor: Colors.primaryDark,
          headerTitleStyle: {
            fontWeight: '700',
            color: '#0F172A',
          },
          contentStyle: {
            backgroundColor: Colors.background,
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/reset-password" options={{ headerShown: false }} />
        <Stack.Screen name="chat/[id]" options={{ title: t('screens.chat') }} />
        <Stack.Screen name="reports/[id]" options={{ title: t('screens.reportDetail') }} />
        <Stack.Screen name="tools/organ-clock" options={{ title: t('screens.organClock') }} />
        <Stack.Screen name="tools/constitution" options={{ title: t('screens.constitution') }} />
        <Stack.Screen name="tools/checkin" options={{ title: t('screens.checkin') }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="legal/privacy" options={{ title: t('screens.privacy') }} />
        <Stack.Screen name="legal/terms" options={{ title: t('screens.terms') }} />
        <Stack.Screen
          name="emergency"
          options={{
            presentation: 'modal',
            title: t('screens.emergency'),
            headerStyle: { backgroundColor: Colors.dangerDark },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: { color: '#FFFFFF', fontWeight: '700' },
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
