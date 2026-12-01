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
import { useAuthStore } from '../../src/store/authStore';
import AuraIcon from '../../src/components/AuraIcon';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const { acceptDisclaimer, acceptHealthDataConsent, email, logout, error, clearError } =
    useAuthStore();

  const handleNext = async () => {
    clearError();
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (!disclaimerAccepted) return;
      const ok = await acceptDisclaimer();
      if (ok) setStep(3);
    } else if (step === 3) {
      if (!consentAccepted) return;
      const ok = await acceptHealthDataConsent();
      if (ok) router.replace('/(tabs)');
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top user badge */}
        <View style={styles.topRow}>
          <Text style={styles.signedInAs}>
            {email ? `${t('onboarding.signedInAs')} ${email}` : t('onboarding.setup')}
          </Text>
          <TouchableOpacity
            onPress={() => {
              logout();
              router.replace('/(auth)/login');
            }}
          >
            <Text style={styles.switchLink}>{t('onboarding.switchAccount')}</Text>
          </TouchableOpacity>
        </View>

        {/* Step Indicator */}
        <View style={styles.stepIndicatorContainer}>
          <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step >= 3 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step >= 3 && styles.stepDotActive]} />
        </View>

        {error ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FECACA',
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <AuraIcon name="alert-triangle" size={15} color="#DC2626" strokeWidth={2} />
            <Text style={{ flex: 1, fontSize: 12, color: '#B91C1C', fontWeight: '600' }}>{error}</Text>
          </View>
        ) : null}

        {/* Step 1: Value Proposition */}
        {step === 1 && (
          <View style={styles.card}>
            <View style={styles.badgePill}>
              <AuraIcon name="leaf" size={14} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.badgeText}>AuraHealth Integrative AI</Text>
            </View>
            <Text style={styles.title}>{t('onboarding.step1Title')}</Text>
            <Text style={styles.description}>{t('onboarding.step1Desc')}</Text>

            <View style={styles.featureBox}>
              <View style={styles.featureIconBox}>
                <AuraIcon name="sparkles" size={18} color="#0D9488" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>Dual Clinical Perspective</Text>
                <Text style={styles.featureText}>
                  Modern Functional Medicine biochemical root causes paired with Traditional Chinese Medicine (TCM) energetics.
                </Text>
              </View>
            </View>

            <View style={styles.featureBox}>
              <View style={styles.featureIconBox}>
                <AuraIcon name="activity" size={18} color="#0D9488" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>Optimal vs Standard Ranges</Text>
                <Text style={styles.featureText}>
                  Visualize lab biomarkers on dual Functional Optimal and Conventional lab reference spectra.
                </Text>
              </View>
            </View>

            <View style={styles.featureBox}>
              <View style={styles.featureIconBox}>
                <AuraIcon name="clock" size={18} color="#0D9488" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>TCM Organ Clock & Constitution</Text>
                <Text style={styles.featureText}>
                  Track daily circadian meridian windows and build personalized root-cause habits.
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Step 2: Medical Disclaimer */}
        {step === 2 && (
          <View style={styles.card}>
            <View style={[styles.badgePill, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
              <AuraIcon name="alert-triangle" size={14} color="#DC2626" strokeWidth={2.2} />
              <Text style={[styles.badgeText, { color: '#B91C1C' }]}>Clinical Safety Boundary</Text>
            </View>
            <Text style={styles.title}>{t('onboarding.step2Title')}</Text>
            <Text style={styles.description}>{t('onboarding.step2Desc')}</Text>

            <TouchableOpacity
              style={styles.consentCard}
              onPress={() => setDisclaimerAccepted(!disclaimerAccepted)}
              activeOpacity={0.8}
            >
              <Switch
                value={disclaimerAccepted}
                onValueChange={setDisclaimerAccepted}
                trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
              />
              <Text style={styles.consentLabel}>{t('onboarding.disclaimerCheck')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Step 3: Explicit Health Data Consent */}
        {step === 3 && (
          <View style={styles.card}>
            <View style={[styles.badgePill, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
              <AuraIcon name="shield-check" size={14} color="#059669" strokeWidth={2.2} />
              <Text style={[styles.badgeText, { color: '#15803D' }]}>GDPR Data Sovereignty</Text>
            </View>
            <Text style={styles.title}>{t('onboarding.step3Title')}</Text>
            <Text style={styles.description}>{t('onboarding.step3Desc')}</Text>

            <TouchableOpacity
              style={styles.consentCard}
              onPress={() => setConsentAccepted(!consentAccepted)}
              activeOpacity={0.8}
            >
              <Switch
                value={consentAccepted}
                onValueChange={setConsentAccepted}
                trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
              />
              <Text style={styles.consentLabel}>{t('onboarding.consentCheck')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Bottom Floating Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.continueButton,
            ((step === 2 && !disclaimerAccepted) || (step === 3 && !consentAccepted)) &&
              styles.continueButtonDisabled,
          ]}
          onPress={handleNext}
          disabled={(step === 2 && !disclaimerAccepted) || (step === 3 && !consentAccepted)}
          activeOpacity={0.85}
        >
          <Text style={styles.continueButtonText}>
            {step === 3 ? 'Enter AuraHealth' : 'Continue'}
          </Text>
          <AuraIcon name="arrow-right" size={16} color="#FFFFFF" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 120,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  signedInAs: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  switchLink: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '700',
  },
  stepIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  stepDotActive: {
    backgroundColor: '#0D9488',
  },
  stepLine: {
    width: 48,
    height: 3,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: '#0D9488',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
    marginBottom: 14,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
    marginBottom: 20,
  },
  featureBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  featureIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  featureText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
  consentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 8,
  },
  consentLabel: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
    fontWeight: '600',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'center',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    width: '100%',
    maxWidth: 500,
    paddingVertical: 14,
    borderRadius: 14,
  },
  continueButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
