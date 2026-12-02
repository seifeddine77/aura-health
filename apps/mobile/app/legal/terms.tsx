import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { LEGAL_POLICY } from '../../src/config/constants';
import AuraIcon from '../../src/components/AuraIcon';

export default function TermsOfServiceScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.75}>
          <AuraIcon name="arrow-left" size={16} color={Colors.primaryDark} strokeWidth={2.2} />
          <Text style={styles.backBtnText}>{t('common.back')}</Text>
        </TouchableOpacity>

        <Text style={[Typography.h1, styles.title]}>{t('legal.termsTitle')}</Text>
        <Text style={styles.effectiveDate}>
          {t('legal.effectiveLabel')}: {LEGAL_POLICY.EFFECTIVE_DATE} • {t('legal.policyWord')} v{LEGAL_POLICY.POLICY_VERSION}
        </Text>

        <View style={styles.alertBox}>
          <View style={styles.alertTitleRow}>
            <AuraIcon name="alert-triangle" size={18} color="#B45309" strokeWidth={2.2} />
            <Text style={styles.alertTitle}>{t('legal.disclaimerBoxTitle')}</Text>
          </View>
          <Text style={styles.alertText}>{t('legal.disclaimerBoxBody')}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.t1Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.t1Body')}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.t2Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.t2Body')}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.t3Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.t3Body')}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.t4Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.t4Body')}</Text>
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
