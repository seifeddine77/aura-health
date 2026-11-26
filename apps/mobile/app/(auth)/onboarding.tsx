import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { useAuthStore } from '../../src/store/authStore';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const { acceptDisclaimer, acceptHealthDataConsent } = useAuthStore();

  const handleNext = async () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (!disclaimerAccepted) return;
      await acceptDisclaimer();
      setStep(3);
    } else if (step === 3) {
      if (!consentAccepted) return;
      await acceptHealthDataConsent();
      router.replace('/(tabs)');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Step Indicator */}
        <View style={styles.stepIndicatorContainer}>
          <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step >= 3 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 3 && styles.stepDotActive]} />
        </View>

        {/* Step 1: Value Proposition */}
        {step === 1 && (
          <View style={styles.card}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>AuraHealth</Text>
            </View>
            <Text style={[Typography.h1, styles.title]}>{t('onboarding.step1Title')}</Text>
            <Text style={[Typography.body, styles.description]}>
              {t('onboarding.step1Desc')}
            </Text>

            <View style={styles.featureBox}>
              <Text style={styles.featureTitle}>✓ Dual Perspective</Text>
              <Text style={styles.featureText}>
                Modern Functional Medicine & Traditional Chinese Medicine (TCM) insights side-by-side.
              </Text>
            </View>

            <View style={styles.featureBox}>
              <Text style={styles.featureTitle}>✓ Clear Lab Explanations</Text>
              <Text style={styles.featureText}>
                Turn complex blood test markers into plain-language actionable understanding.
              </Text>
            </View>
          </View>
        )}

        {/* Step 2: Medical Disclaimer */}
        {step === 2 && (
          <View style={styles.card}>
            <View style={[styles.badge, { backgroundColor: '#FEF2F2' }]}>
              <Text style={[styles.badgeText, { color: Colors.danger }]}>Important Safety Policy</Text>
            </View>
            <Text style={[Typography.h1, styles.title]}>{t('onboarding.step2Title')}</Text>
            <Text style={[Typography.body, styles.description]}>
              {t('onboarding.step2Desc')}
            </Text>

            <View style={styles.consentRow}>
              <Switch
                value={disclaimerAccepted}
                onValueChange={setDisclaimerAccepted}
                trackColor={{ false: Colors.border, true: Colors.primary }}
              />
              <Text style={styles.consentLabel}>{t('onboarding.disclaimerCheck')}</Text>
            </View>
          </View>
        )}

        {/* Step 3: Explicit Health Data Consent */}
        {step === 3 && (
          <View style={styles.card}>
            <View style={[styles.badge, { backgroundColor: '#F0FDF4' }]}>
              <Text style={[styles.badgeText, { color: Colors.accentSage }]}>Privacy & Encryption</Text>
            </View>
            <Text style={[Typography.h1, styles.title]}>{t('onboarding.step3Title')}</Text>
            <Text style={[Typography.body, styles.description]}>
              {t('onboarding.step3Desc')}
            </Text>

            <View style={styles.consentRow}>
              <Switch
                value={consentAccepted}
                onValueChange={setConsentAccepted}
                trackColor={{ false: Colors.border, true: Colors.primary }}
              />
              <Text style={styles.consentLabel}>{t('onboarding.consentCheck')}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.button,
            (step === 2 && !disclaimerAccepted) || (step === 3 && !consentAccepted)
              ? styles.buttonDisabled
              : null,
          ]}
          onPress={handleNext}
          disabled={(step === 2 && !disclaimerAccepted) || (step === 3 && !consentAccepted)}
        >
          <Text style={styles.buttonText}>
            {step === 3 ? t('onboarding.getStarted') : t('common.continue')}
          </Text>
        </TouchableOpacity>

        {step === 1 && (
          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => router.push('/(auth)/login')}
          >
            <Text style={styles.loginLinkText}>
              Vous avez déjà un compte ? <Text style={styles.loginHighlight}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 16,
  },
  stepIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  stepDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.border,
  },
  stepDotActive: {
    backgroundColor: Colors.primary,
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: Colors.border,
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: Colors.primary,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 16,
  },
  badgeText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: Colors.text,
    marginBottom: 12,
  },
  description: {
    color: Colors.textMuted,
    marginBottom: 24,
  },
  featureBox: {
    backgroundColor: '#F1F5F9',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginBottom: 4,
  },
  featureText: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  consentLabel: {
    flex: 1,
    marginLeft: 12,
    fontSize: 13,
    color: Colors.text,
    lineHeight: 18,
  },
  bottomBar: {
    padding: 24,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  button: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#94A3B8',
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loginLink: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 4,
  },
  loginLinkText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  loginHighlight: {
    color: Colors.primary,
    fontWeight: '700',
  },
});
