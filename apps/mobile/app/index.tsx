import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../src/store/authStore';
import { Colors } from '../src/theme/colors';

export default function IndexScreen() {
  const router = useRouter();
  const { canAccessChat, isAuthenticated } = useAuthStore();

  useEffect(() => {
    // If not authenticated or consents not accepted, redirect to onboarding
    if (!isAuthenticated || !canAccessChat) {
      router.replace('/(auth)/onboarding');
    } else {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, canAccessChat]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
