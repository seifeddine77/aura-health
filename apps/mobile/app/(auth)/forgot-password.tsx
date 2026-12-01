import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../src/services/apiClient';
import AuraIcon from '../../src/components/AuraIcon';

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleRequestReset = async () => {
    setError(null);
    setSentMessage(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.forgotPassword(email.trim());
      setSentMessage(
        res.email_dispatched
          ? res.message
          : `${res.message} (SMTP delivery requires SMTP_HOST on the server.)`
      );
    } catch (err: any) {
      setError(err?.message || 'Unable to process password reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.container}>
            <TouchableOpacity
              style={styles.backRow}
              onPress={() => router.replace('/(auth)/login')}
              activeOpacity={0.7}
            >
              <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.backText}>{t('auth.backToLogin')}</Text>
            </TouchableOpacity>

            <View style={styles.card}>
              <View style={styles.iconCircle}>
                <AuraIcon name="lock" size={24} color="#0D9488" strokeWidth={2.2} />
              </View>
              <Text style={styles.title}>{t('auth.forgotTitle')}</Text>
              <Text style={styles.subtitle}>{t('auth.forgotSubtitle')}</Text>

              {error && (
                <View style={styles.errorBox}>
                  <AuraIcon name="alert-triangle" size={15} color="#DC2626" strokeWidth={2.2} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {sentMessage && (
                <View style={styles.infoBox}>
                  <AuraIcon name="check-circle" size={15} color="#0F766E" strokeWidth={2.2} />
                  <Text style={styles.infoText}>{sentMessage}</Text>
                </View>
              )}

              <Text style={styles.label}>{t('auth.email')}</Text>
              <TextInput
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                onSubmitEditing={handleRequestReset}
              />

              <TouchableOpacity
                style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
                onPress={handleRequestReset}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>{t('auth.sendResetBtn')}</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryLink}
                onPress={() => router.push('/(auth)/reset-password')}
                activeOpacity={0.75}
              >
                <Text style={styles.secondaryLinkText}>{t('auth.haveTokenLink')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  container: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  backText: { fontSize: 13, fontWeight: '700', color: '#0D9488' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#64748B', lineHeight: 19, marginBottom: 18 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 12, fontWeight: '600', color: '#B91C1C' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  infoText: { flex: 1, fontSize: 12, fontWeight: '600', color: '#0F766E', lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 16,
  },
  primaryBtn: {
    backgroundColor: '#0D9488',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  secondaryLink: { marginTop: 14, alignItems: 'center' },
  secondaryLinkText: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
});
