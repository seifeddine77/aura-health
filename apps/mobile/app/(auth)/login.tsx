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
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { changeLanguage, SupportedLocale } from '../../src/i18n';
import { useAuthStore } from '../../src/store/authStore';
import { ENV } from '../../src/config/env';
import AuraIcon, { GoogleBrandIcon, AppleBrandIcon } from '../../src/components/AuraIcon';

export default function LoginScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const {
    loginWithEmail,
    registerWithEmail,
    loginWithSocial,
    loginAsDemoPatient,
    isLoading,
    error,
    clearError,
  } = useAuthStore();

  const navigatePostAuth = () => {
    const state = useAuthStore.getState();
    if (!state.canAccessChat) {
      router.replace('/(auth)/onboarding');
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleAuth = async () => {
    setLocalError(null);
    clearError();

    if (!email.trim() || !email.includes('@')) {
      setLocalError(t('auth.invalidEmailErr'));
      return;
    }
    if (!password || password.length < 6) {
      setLocalError(t('auth.shortPasswordErr'));
      return;
    }

    const ok = isSignUp
      ? await registerWithEmail(email, password, fullName)
      : await loginWithEmail(email, password);

    if (ok) {
      navigatePostAuth();
    }
  };

  const handleSocial = async (provider: 'google' | 'apple') => {
    setLocalError(null);
    clearError();

    if (ENV.SUPABASE_URL) {
      const redirectTo =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.origin
          : 'aurahealth://auth-callback';
      const oauthUrl = `${ENV.SUPABASE_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectTo)}`;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.href = oauthUrl;
        return;
      }
      try {
        await Linking.openURL(oauthUrl);
        return;
      } catch {
        setLocalError(t('auth.oauthOpenErr'));
        return;
      }
    }

    if (ENV.ENABLE_DEMO_MODE && ENV.SOCIAL_DEMO_DOMAIN) {
      const socialEmail =
        provider === 'google'
          ? `patient.google@${ENV.SOCIAL_DEMO_DOMAIN}`
          : `patient.apple@${ENV.SOCIAL_DEMO_DOMAIN}`;
      const ok = await loginWithSocial(provider, socialEmail, `${provider === 'google' ? 'Google' : 'Apple'} Member`);
      if (ok) navigatePostAuth();
      return;
    }

    setLocalError(
      t('auth.oauthConfigRequired', {
        provider: provider === 'google' ? 'Google' : 'Apple',
      })
    );
  };

  const handleDemoExplore = async () => {
    setLocalError(null);
    clearError();
    const ok = await loginAsDemoPatient();
    if (ok) {
      router.replace('/(tabs)');
    }
  };

  const displayError = localError || error;

  return (
    <SafeAreaView style={styles.safeContainer}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            {/* Brand Header */}
            <View style={styles.header}>
              <View style={styles.logoBadge}>
                <AuraIcon name="leaf" size={28} color="#0D9488" strokeWidth={2.2} />
              </View>
              <Text style={styles.brandTitle}>AuraHealth</Text>
              <Text style={styles.subtitle}>
                {isSignUp ? t('auth.subtitleSignup') : t('auth.subtitleLogin')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                {(['en', 'fr', 'ar'] as SupportedLocale[]).map((loc) => (
                  <TouchableOpacity
                    key={loc}
                    onPress={() => changeLanguage(loc)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: i18n.language === loc ? '#0D9488' : '#E2E8F0',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: i18n.language === loc ? '#FFFFFF' : '#475569',
                      }}
                    >
                      {loc.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Instant Demo Banner (only visible when demo mode is enabled) */}
            {ENV.ENABLE_DEMO_MODE && (
              <TouchableOpacity
                style={styles.demoCard}
                onPress={handleDemoExplore}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                <View style={styles.demoIconCircle}>
                  <AuraIcon name="sparkles" size={18} color="#0D9488" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.demoCardTitle}>Instant Demo Patient (Sarah H.)</Text>
                  <Text style={styles.demoCardSub}>
                    Pre-loaded with thyroid labs, check-in trends & consultations
                  </Text>
                </View>
                <AuraIcon name="arrow-right" size={16} color="#0D9488" strokeWidth={2.4} />
              </TouchableOpacity>
            )}

            {/* Auth Form Card */}
            <View style={styles.formCard}>
              {/* Mode Switch Pill */}
              <View style={styles.modeSwitch}>
                <TouchableOpacity
                  style={[styles.modeTab, !isSignUp && styles.modeTabActive]}
                  onPress={() => {
                    setIsSignUp(false);
                    setLocalError(null);
                    clearError();
                  }}
                >
                  <Text style={[styles.modeTabText, !isSignUp && styles.modeTabTextActive]}>
                    {t('auth.login')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeTab, isSignUp && styles.modeTabActive]}
                  onPress={() => {
                    setIsSignUp(true);
                    if (ENV.ENABLE_DEMO_MODE && email === ENV.DEMO_EMAIL) {
                      setEmail('');
                      setPassword('');
                    }
                    setLocalError(null);
                    clearError();
                  }}
                >
                  <Text style={[styles.modeTabText, isSignUp && styles.modeTabTextActive]}>
                    {t('auth.signup')}
                  </Text>
                </TouchableOpacity>
              </View>

              {displayError ? (
                <View style={styles.errorBanner}>
                  <AuraIcon name="alert-triangle" size={15} color="#DC2626" strokeWidth={2.2} />
                  <Text style={styles.errorText}>{displayError}</Text>
                </View>
              ) : null}

              {isSignUp && (
                <View style={{ marginBottom: 14 }}>
                  <Text style={styles.inputLabel}>{t('auth.fullName')}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Alex Morgan"
                    placeholderTextColor="#94A3B8"
                    value={fullName}
                    onChangeText={setFullName}
                  />
                </View>
              )}

              <Text style={styles.inputLabel}>{t('auth.email')}</Text>
              <TextInput
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 14,
                  marginBottom: 6,
                }}
              >
                <Text style={[styles.inputLabel, { marginBottom: 0 }]}>{t('auth.password')}</Text>
                {!isSignUp && (
                  <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#0D9488' }}>
                      {t('auth.forgotPassword')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor="#94A3B8"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  onSubmitEditing={handleAuth}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeBtn}
                  activeOpacity={0.7}
                >
                  <AuraIcon
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={17}
                    color="#64748B"
                    strokeWidth={2}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
                onPress={handleAuth}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.submitBtnText}>
                      {isSignUp ? t('auth.createAccountBtn') : t('auth.signInBtn')}
                    </Text>
                    <AuraIcon name="arrow-right" size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </>
                )}
              </TouchableOpacity>

              <View style={styles.dividerRow}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>{t('auth.orContinue')}</Text>
                <View style={styles.divider} />
              </View>

              {/* Social Logins */}
              <View style={styles.socialRow}>
                <TouchableOpacity
                  style={styles.socialBtn}
                  onPress={() => handleSocial('google')}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  <GoogleBrandIcon size={17} />
                  <Text style={styles.socialBtnText}>{t('auth.googleSignIn')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.socialBtn, styles.appleBtn]}
                  onPress={() => handleSocial('apple')}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  <AppleBrandIcon size={17} color="#FFFFFF" />
                  <Text style={[styles.socialBtnText, styles.appleBtnText]}>{t('auth.appleSignIn')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Legal Footer Links */}
            <View style={styles.legalRow}>
              <AuraIcon name="lock" size={12} color="#64748B" strokeWidth={2} />
              <Text style={styles.legalText}>{t('auth.encryptedFooter')} • </Text>
              <TouchableOpacity onPress={() => router.push('/legal/privacy')}>
                <Text style={styles.legalLink}>{t('auth.privacyLink')}</Text>
              </TouchableOpacity>
              <Text style={styles.legalText}> • </Text>
              <TouchableOpacity onPress={() => router.push('/legal/terms')}>
                <Text style={styles.legalLink}>{t('auth.termsLink')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 28,
  },
  content: {
    paddingHorizontal: 20,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 22,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#99F6E4',
    marginBottom: 12,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 2,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.6,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#5EEAD4',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  demoIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  demoCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F766E',
  },
  demoCardSub: {
    fontSize: 11,
    color: '#0D9488',
    marginTop: 1,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 18,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 9,
  },
  modeTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 1,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  modeTabTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#B91C1C',
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 18,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    paddingHorizontal: 10,
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 10,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  socialBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  appleBtn: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  appleBtnText: {
    color: '#FFFFFF',
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    flexWrap: 'wrap',
  },
  legalText: {
    fontSize: 11,
    color: '#64748B',
    marginLeft: 4,
  },
  legalLink: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
});
