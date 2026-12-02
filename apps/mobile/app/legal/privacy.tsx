import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { LEGAL_POLICY } from '../../src/config/constants';
import AuraIcon from '../../src/components/AuraIcon';

export default function PrivacyPolicyScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.75}>
          <AuraIcon name="arrow-left" size={16} color={Colors.primaryDark} strokeWidth={2.2} />
          <Text style={styles.backBtnText}>{t('common.back')}</Text>
        </TouchableOpacity>

        <Text style={[Typography.h1, styles.title]}>{t('legal.privacyTitle')}</Text>
        <Text style={styles.effectiveDate}>
          {t('legal.effectiveLabel')}: {LEGAL_POLICY.EFFECTIVE_DATE} • {t('legal.policyWord')} v{LEGAL_POLICY.POLICY_VERSION}
        </Text>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.p1Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.p1Body')}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.p2Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.p2Body')}</Text>
          <View style={styles.bulletGroup}>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p2B1Label')}</Text>
              {t('legal.p2B1Text')}
            </Text>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p2B2Label')}</Text>
              {t('legal.p2B2Text')}
            </Text>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p2B3Label')}</Text>
              {t('legal.p2B3Text')}
            </Text>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p2B4Label')}</Text>
              {t('legal.p2B4Text')}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.p3Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.p3Body')}</Text>
          <View style={styles.bulletGroup}>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p3B1Label')}</Text>
              {t('legal.p3B1Text')}
            </Text>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p3B2Label')}</Text>
              {t('legal.p3B2Text')}
            </Text>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p3B3Label')}</Text>
              {t('legal.p3B3Text')}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.p4Title')}</Text>
          <Text style={[Typography.body, styles.text]}>{t('legal.p4Body')}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.p5Title')}</Text>
          <View style={styles.bulletGroup}>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p5B1Label')}</Text>
              {t('legal.p5B1Text')}
            </Text>
            <Text style={styles.bulletLine}>
              <Text style={styles.bold}>{t('legal.p5B2Label')}</Text>
              {t('legal.p5B2Text')}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>{t('legal.p6Title')}</Text>
          <Text style={[Typography.body, styles.text]}>
            {t('legal.p6Body')}{'\n'}
            <Text style={styles.bold}>{LEGAL_POLICY.DPO_EMAIL}</Text>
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
    marginBottom: 24,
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
  bulletGroup: {
    marginTop: 8,
    gap: 8,
  },
  bulletLine: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 21,
  },
  bold: {
    fontWeight: '700',
    color: '#0F172A',
  },
});
