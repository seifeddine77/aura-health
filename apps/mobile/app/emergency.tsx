import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import AuraIcon from '../src/components/AuraIcon';
import { EMERGENCY_DISPATCHERS, EmergencyDispatcher } from '../src/config/constants';

export default function EmergencyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCall = async (dispatcher: EmergencyDispatcher) => {
    const localizedTitle = dispatcher.titleKey ? t(dispatcher.titleKey) : dispatcher.title;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(dispatcher.dialNumber);
        setFeedback(t('emergencyExtra.copiedFeedback', { num: dispatcher.dialNumber, title: localizedTitle }));
        setTimeout(() => setFeedback(null), 4000);
      } catch {
        setFeedback(t('emergencyExtra.dialFeedback', { num: dispatcher.dialNumber }));
      }
    }
    try {
      await Linking.openURL(`tel:${dispatcher.dialNumber}`);
    } catch {
      setFeedback(t('emergencyExtra.dialFeedback', { num: dispatcher.dialNumber }));
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Back Link */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <AuraIcon name="arrow-left" size={16} color="#64748B" strokeWidth={2.2} />
          <Text style={styles.backButtonText}>{t('common.back')}</Text>
        </TouchableOpacity>

        {/* Emergency Alert Header */}
        <View style={styles.alertHeader}>
          <View style={styles.alertIconCircle}>
            <AuraIcon name="alert-triangle" size={32} color="#DC2626" strokeWidth={2.2} />
          </View>
          <Text style={styles.title}>{t('emergency.title')}</Text>
          <Text style={styles.warningText}>{t('emergency.warning')}</Text>
        </View>

        {feedback && (
          <View style={styles.feedbackToast}>
            <AuraIcon name="phone" size={14} color="#991B1B" strokeWidth={2.2} />
            <Text style={styles.feedbackText}>{feedback}</Text>
          </View>
        )}

        {/* Emergency Call Buttons */}
        <Text style={styles.sectionHeading}>{t('emergencyExtra.dispatchHeading')}</Text>

        <View style={styles.callButtonsContainer}>
          {EMERGENCY_DISPATCHERS.map((d) => (
            <TouchableOpacity
              key={d.id}
              style={styles.callBtn}
              onPress={() => handleCall(d)}
              activeOpacity={0.8}
            >
              <View style={[styles.regionCodeBadge, { backgroundColor: d.badgeBg }]}>
                <Text style={[styles.regionCodeText, { color: d.badgeText }]}>{d.regionCode}</Text>
              </View>
              <View style={styles.callBtnTextContainer}>
                <Text style={styles.callBtnTitle}>{d.titleKey ? t(d.titleKey) : d.title}</Text>
                <Text style={styles.callBtnSub}>{d.subtitleKey ? t(d.subtitleKey) : d.subtitle}</Text>
              </View>
              <View style={styles.callPill}>
                <AuraIcon name="phone" size={13} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.callPillText}>{d.callLabelKey ? t(d.callLabelKey) : d.callLabel}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Ad Suppression & Safety Policy */}
        <View style={styles.safetyPolicyCard}>
          <AuraIcon name="shield-check" size={18} color="#0D9488" strokeWidth={2} />
          <Text style={styles.safetyPolicyText}>
            {t('emergencyExtra.safetyProtocol')}
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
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
    paddingTop: Platform.OS === 'web' ? 24 : 12,
    paddingBottom: 40,
    maxWidth: 820,
    alignSelf: 'center',
    width: '100%',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
  },
  alertHeader: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FECACA',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  alertIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#991B1B',
    textAlign: 'center',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 520,
  },
  feedbackToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  feedbackText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#991B1B' },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  callButtonsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  regionCodeBadge: {
    minWidth: 46,
    height: 40,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regionCodeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  callBtnTextContainer: { flex: 1 },
  callBtnTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  callBtnSub: {
    fontSize: 12,
    color: '#64748B',
  },
  callPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  callPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  safetyPolicyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F0FDFA',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  safetyPolicyText: {
    flex: 1,
    fontSize: 12,
    color: '#0F766E',
    lineHeight: 18,
  },
});
