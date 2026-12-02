import React, { useState, useEffect } from 'react';
import { Platform, View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../src/theme/colors';
import { Typography } from '../src/theme/typography';
import { ENV } from '../src/config/env';
import { apiClient } from '../src/services/apiClient';
import { startSubscriptionCheckout, restoreSubscriptionEntitlement } from '../src/services/subscriptionService';
import { useAuthStore } from '../src/store/authStore';
import AuraIcon, { IconName } from '../src/components/AuraIcon';

export default function PaywallScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { checkout } = useLocalSearchParams<{ checkout?: string }>();
  const { isAuthenticated, userId, setPremiumStatus } = useAuthStore();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(
    null
  );

  const premiumFeatures: Array<{ icon: IconName; title: string; desc: string }> = [
    { icon: 'sparkles', title: t('paywallExtra.feat1Title'), desc: t('paywallExtra.feat1Desc') },
    { icon: 'file-text', title: t('paywallExtra.feat2Title'), desc: t('paywallExtra.feat2Desc') },
    { icon: 'trending-up', title: t('paywallExtra.feat3Title'), desc: t('paywallExtra.feat3Desc') },
    { icon: 'shield-check', title: t('paywallExtra.feat4Title'), desc: t('paywallExtra.feat4Desc') },
  ];

  useEffect(() => {
    if (checkout === 'success') {
      setBanner({ type: 'success', text: t('paywallExtra.checkoutSuccessMsg') });
    } else if (checkout === 'cancel') {
      setBanner({ type: 'info', text: t('paywallExtra.checkoutCancelMsg') });
    }
    if (!isAuthenticated) return;
    apiClient
      .getQuotas()
      .then((q) => {
        if (q?.is_premium) {
          setIsPremium(true);
          setPremiumStatus(true);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, checkout]);

  const handleSubscribe = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }

    if (!ENV.ENABLE_DEMO_MODE) {
      setLoading(true);
      setBanner(null);
      try {
        const res = await startSubscriptionCheckout(selectedPlan, userId);
        if (res.status === 'redirected' && res.checkoutUrl && typeof window !== 'undefined') {
          window.location.href = res.checkoutUrl;
          return;
        }
        if (res.status === 'purchased') {
          const prem = Boolean(res.isPremium);
          setIsPremium(prem);
          setPremiumStatus(prem);
          setBanner({ type: 'success', text: t('paywallExtra.demoWelcomeMsg') });
          return;
        }
        setBanner({
          type: 'info',
          text:
            Platform.OS === 'web'
              ? t('paywallExtra.checkoutConfigHint')
              : t('paywallExtra.nativeStoreHint'),
        });
      } catch (err: any) {
        setBanner({
          type: 'info',
          text:
            err?.message ||
            (Platform.OS === 'web'
              ? t('paywallExtra.checkoutConfigHint')
              : t('paywallExtra.nativeStoreHint')),
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setBanner(null);
    try {
      const updated = await apiClient.upgradeDemo(selectedPlan);
      const prem = Boolean(updated?.is_premium);
      setIsPremium(prem);
      setPremiumStatus(prem);
      setBanner({
        type: 'success',
        text: t('paywallExtra.demoWelcomeMsg'),
      });
    } catch (err: any) {
      setBanner({
        type: 'error',
        text: err?.message || t('paywallExtra.restoreErrMsg'),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    setLoading(true);
    setBanner(null);
    try {
      const res = await restoreSubscriptionEntitlement();
      const prem = Boolean(res.isPremium);
      setIsPremium(prem);
      setPremiumStatus(prem);
      setBanner({
        type: prem ? 'success' : 'info',
        text: prem ? t('paywallExtra.restoreSuccessMsg') : t('paywallExtra.restoreEmptyMsg'),
      });
    } catch (err: any) {
      setBanner({
        type: 'error',
        text: err?.message || t('paywallExtra.restoreErrMsg'),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Close Button */}
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <AuraIcon name="x" size={18} color="#FFFFFF" strokeWidth={2.4} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.badge}>
            <AuraIcon name="sparkles" size={13} color={Colors.primaryLight} strokeWidth={2.2} />
            <Text style={styles.badgeText}>{t('paywall.badge')}</Text>
          </View>
          <Text style={[Typography.h1, styles.title]}>{t('paywall.title')}</Text>
          <Text style={styles.subtitle}>{t('paywall.subtitle')}</Text>
        </View>

        {banner && (
          <View
            style={[
              styles.bannerBox,
              banner.type === 'error'
                ? styles.bannerError
                : banner.type === 'success'
                ? styles.bannerSuccess
                : styles.bannerInfo,
            ]}
          >
            <AuraIcon
              name={
                banner.type === 'error'
                  ? 'alert-triangle'
                  : banner.type === 'success'
                  ? 'check-circle'
                  : 'info'
              }
              size={16}
              color={
                banner.type === 'error'
                  ? '#FCA5A5'
                  : banner.type === 'success'
                  ? '#6EE7B7'
                  : '#5EEAD4'
              }
              strokeWidth={2.2}
            />
            <Text style={styles.bannerText}>{banner.text}</Text>
          </View>
        )}

        {/* Feature List */}
        <View style={styles.featuresCard}>
          {premiumFeatures.map((feat, idx) => (
            <View
              key={feat.title}
              style={[styles.featureRow, idx === premiumFeatures.length - 1 && { marginBottom: 0 }]}
            >
              <View style={styles.featureIconCircle}>
                <AuraIcon name={feat.icon} size={18} color={Colors.primaryLight} strokeWidth={2.2} />
              </View>
              <View style={styles.featureTextBox}>
                <Text style={styles.featureTitle}>{feat.title}</Text>
                <Text style={styles.featureDesc}>{feat.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Plan Cards */}
        <View style={styles.planContainer}>
          <TouchableOpacity
            style={[styles.planCard, selectedPlan === 'yearly' && styles.planCardSelected]}
            onPress={() => setSelectedPlan('yearly')}
            activeOpacity={0.85}
          >
            <View style={styles.discountTag}>
              <Text style={styles.discountText}>{t('paywallExtra.yearlyBadge')}</Text>
            </View>
            <Text style={styles.planName}>{t('paywall.yearly')}</Text>
            <Text style={styles.planPrice}>{t('paywallExtra.yearlyPrice')}</Text>
            <Text style={styles.planSub}>({t('paywallExtra.yearlySub')})</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardSelected]}
            onPress={() => setSelectedPlan('monthly')}
            activeOpacity={0.85}
          >
            <Text style={styles.planName}>{t('paywall.monthly')}</Text>
            <Text style={styles.planPrice}>{t('paywallExtra.monthlyPrice')}</Text>
            <Text style={styles.planSub}>{t('paywallExtra.monthlySub')}</Text>
          </TouchableOpacity>
        </View>

        {/* CTA Button */}
        {isPremium ? (
          <TouchableOpacity
            style={[styles.subscribeBtn, { backgroundColor: '#059669' }]}
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <AuraIcon name="check-circle" size={18} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={styles.subscribeBtnText}>{t('paywallExtra.activeCtaBtn')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.subscribeBtn}
            onPress={handleSubscribe}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.subscribeBtnText}>
                  {t('paywall.continueBtn')} ({selectedPlan === 'yearly' ? t('paywall.yearly') : t('paywall.monthly')})
                </Text>
                <AuraIcon name="arrow-right" size={17} color="#FFFFFF" strokeWidth={2.2} />
              </>
            )}
          </TouchableOpacity>
        )}

        {/* Restore Purchases */}
        <TouchableOpacity style={styles.restoreBtn} onPress={handleRestore} disabled={loading}>
          <Text style={styles.restoreBtnText}>{t('paywall.restoreBtn')}</Text>
        </TouchableOpacity>

        <Text style={styles.legalNotice}>
          {t('paywallExtra.legalNotice')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scroll: {
    padding: 24,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 22,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(13, 148, 136, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  badgeText: {
    color: Colors.primaryLight,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: '#94A3B8',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    maxWidth: 480,
  },
  bannerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 18,
  },
  bannerSuccess: { backgroundColor: 'rgba(5, 150, 105, 0.2)', borderColor: '#10B981' },
  bannerInfo: { backgroundColor: 'rgba(13, 148, 136, 0.2)', borderColor: '#2DD4BF' },
  bannerError: { backgroundColor: 'rgba(220, 38, 38, 0.2)', borderColor: '#EF4444' },
  bannerText: { flex: 1, color: '#F8FAFC', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  featuresCard: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 14,
  },
  featureIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(13, 148, 136, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.35)',
  },
  featureTextBox: { flex: 1 },
  featureTitle: { color: '#F8FAFC', fontSize: 15, fontWeight: '700' },
  featureDesc: { color: '#94A3B8', fontSize: 12, marginTop: 2, lineHeight: 17 },
  planContainer: { gap: 12, marginBottom: 22 },
  planCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 18,
    borderWidth: 2,
    borderColor: '#334155',
    position: 'relative',
  },
  planCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(13, 148, 136, 0.14)',
  },
  discountTag: {
    position: 'absolute',
    top: -10,
    right: 16,
    backgroundColor: Colors.accentSage,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  planName: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  planPrice: { color: Colors.primaryLight, fontSize: 19, fontWeight: '800', marginTop: 4 },
  planSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  subscribeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    marginBottom: 12,
  },
  subscribeBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  restoreBtn: { paddingVertical: 10, alignItems: 'center', marginBottom: 18 },
  restoreBtnText: { color: '#94A3B8', fontSize: 13, fontWeight: '600' },
  legalNotice: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
