import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../src/theme/colors';
import { Typography } from '../src/theme/typography';

export default function PaywallScreen() {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');

  const handleSubscribe = () => {
    Alert.alert(
      'RevenueCat Checkout',
      `Simulating purchase of ${selectedPlan === 'yearly' ? 'Yearly ($79.99/yr)' : 'Monthly ($9.99/mo)'} plan.`,
      [
        {
          text: 'Complete Purchase',
          onPress: () => {
            Alert.alert('Subscribed!', 'Welcome to AuraHealth Premium! All quotas are now unlimited.');
            router.back();
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleRestore = () => {
    Alert.alert('Restored', 'Your subscription was successfully restored.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>AURAHEALTH PREMIUM</Text>
          </View>
          <Text style={[Typography.h1, styles.title]}>Unlock Your Full Health Potential</Text>
          <Text style={styles.subtitle}>
            Empower your health journey with unconstrained access to dual-perspective AI insights.
          </Text>
        </View>

        {/* Feature List */}
        <View style={styles.featuresCard}>
          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>✨</Text>
            <View style={styles.featureTextBox}>
              <Text style={styles.featureTitle}>Unlimited AI Health Consultations</Text>
              <Text style={styles.featureDesc}>Ask unlimited questions with no daily limits.</Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>📄</Text>
            <View style={styles.featureTextBox}>
              <Text style={styles.featureTitle}>Unlimited Lab Report Extractions</Text>
              <Text style={styles.featureDesc}>Scan all your blood tests, hormones, and panels.</Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>📈</Text>
            <View style={styles.featureTextBox}>
              <Text style={styles.featureTitle}>Biomarker Tracking Over Time</Text>
              <Text style={styles.featureDesc}>Visualize your ferritin, TSH, and vitamin trends.</Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <Text style={styles.featureIcon}>🛡️</Text>
            <View style={styles.featureTextBox}>
              <Text style={styles.featureTitle}>100% Ad-Free Experience</Text>
              <Text style={styles.featureDesc}>Uninterrupted, private health navigation.</Text>
            </View>
          </View>
        </View>

        {/* Plan Cards */}
        <View style={styles.planContainer}>
          {/* Yearly Plan */}
          <TouchableOpacity
            style={[
              styles.planCard,
              selectedPlan === 'yearly' && styles.planCardSelected,
            ]}
            onPress={() => setSelectedPlan('yearly')}
          >
            <View style={styles.discountTag}>
              <Text style={styles.discountText}>SAVE 33%</Text>
            </View>
            <Text style={styles.planName}>Annual Membership</Text>
            <Text style={styles.planPrice}>$79.99 / year</Text>
            <Text style={styles.planSub}>($6.66 / month — Billed annually)</Text>
          </TouchableOpacity>

          {/* Monthly Plan */}
          <TouchableOpacity
            style={[
              styles.planCard,
              selectedPlan === 'monthly' && styles.planCardSelected,
            ]}
            onPress={() => setSelectedPlan('monthly')}
          >
            <Text style={styles.planName}>Monthly Membership</Text>
            <Text style={styles.planPrice}>$9.99 / month</Text>
            <Text style={styles.planSub}>Cancel anytime</Text>
          </TouchableOpacity>
        </View>

        {/* CTA Button */}
        <TouchableOpacity style={styles.subscribeBtn} onPress={handleSubscribe}>
          <Text style={styles.subscribeBtnText}>
            Continue with {selectedPlan === 'yearly' ? 'Annual Plan' : 'Monthly Plan'}
          </Text>
        </TouchableOpacity>

        {/* Restore Purchases */}
        <TouchableOpacity style={styles.restoreBtn} onPress={handleRestore}>
          <Text style={styles.restoreBtnText}>Restore Purchases</Text>
        </TouchableOpacity>

        <Text style={styles.legalNotice}>
          Payment will be charged to your Apple ID / Google Play account upon confirmation.
          Subscription automatically renews unless cancelled at least 24 hours before the end of the current period.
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
  },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  header: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  badge: {
    backgroundColor: 'rgba(13, 148, 136, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 4,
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
  },
  featuresCard: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#334155',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureIcon: {
    fontSize: 24,
    marginRight: 14,
  },
  featureTextBox: {
    flex: 1,
  },
  featureTitle: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
  },
  featureDesc: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  planContainer: {
    gap: 12,
    marginBottom: 24,
  },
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
    backgroundColor: 'rgba(13, 148, 136, 0.1)',
  },
  discountTag: {
    position: 'absolute',
    top: -10,
    right: 16,
    backgroundColor: Colors.accentSage,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  planName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  planPrice: {
    color: Colors.primaryLight,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  planSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  subscribeBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  subscribeBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  restoreBtn: {
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  restoreBtnText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  legalNotice: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
