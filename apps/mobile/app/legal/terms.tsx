import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { LEGAL_POLICY } from '../../src/config/constants';
import AuraIcon from '../../src/components/AuraIcon';

export default function TermsOfServiceScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.75}>
          <AuraIcon name="arrow-left" size={16} color={Colors.primaryDark} strokeWidth={2.2} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>

        <Text style={[Typography.h1, styles.title]}>Terms of Service</Text>
        <Text style={styles.effectiveDate}>
          Effective Date: {LEGAL_POLICY.EFFECTIVE_DATE} • Policy v{LEGAL_POLICY.POLICY_VERSION}
        </Text>

        <View style={styles.alertBox}>
          <View style={styles.alertTitleRow}>
            <AuraIcon name="alert-triangle" size={18} color="#B45309" strokeWidth={2.2} />
            <Text style={styles.alertTitle}>Essential Medical Disclaimer</Text>
          </View>
          <Text style={styles.alertText}>
            AuraHealth is an informational and educational wellness assistant. It is NOT a medical device
            under EU MDR (Regulation 2017/745) or FDA regulations. It does NOT diagnose diseases, prescribe medications,
            or formulate clinical treatment plans.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>1. No Medical Advice or Doctor-Patient Relationship</Text>
          <Text style={[Typography.body, styles.text]}>
            Use of AuraHealth does not establish a doctor-patient relationship. All generated responses,
            biomarker explanations, and suggestions are intended exclusively to support, rather than replace,
            the relationship between you and your licensed healthcare providers.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>2. Emergency Situations</Text>
          <Text style={[Typography.body, styles.text]}>
            Do NOT use AuraHealth in medical emergencies. If you believe you or someone with you may have a medical emergency,
            call local emergency services (190 / 198 in Tunisia, 15 / 112 in France, 911 in the US, 999 in the UK)
            or go to the nearest emergency room immediately.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>3. Traditional Chinese Medicine (TCM) Perspectives</Text>
          <Text style={[Typography.body, styles.text]}>
            Perspectives grounded in Traditional Chinese Medicine (TCM) or holistic traditions are provided solely
            as complementary, historical wellness perspectives. They are not asserted to possess pharmaceutical or
            clinical curative equivalence under modern clinical trial standards.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>4. Subscriptions & Billing</Text>
          <Text style={[Typography.body, styles.text]}>
            Premium features are billed on a recurring monthly or annual basis via Apple App Store or Google Play.
            You may cancel at any time through your device store settings. Cancellations take effect at the end
            of the current billing period.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'web' ? 24 : 16,
    paddingBottom: 40,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backBtnText: {
    color: Colors.primaryDark,
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    color: Colors.text,
    marginBottom: 6,
  },
  effectiveDate: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: 20,
  },
  alertBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderLeftWidth: 5,
    borderLeftColor: Colors.warning,
  },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  alertTitle: {
    color: '#92400E',
    fontWeight: '800',
    fontSize: 15,
  },
  alertText: {
    color: '#78350F',
    fontSize: 13,
    lineHeight: 20,
  },
  section: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    color: Colors.primaryDark,
    marginBottom: 8,
  },
  text: {
    color: Colors.text,
    lineHeight: 22,
  },
});
