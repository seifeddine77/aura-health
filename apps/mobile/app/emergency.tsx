import React from 'react';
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

export default function EmergencyScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const handleCall = (phoneNumber: string) => {
    Linking.openURL(`tel:${phoneNumber}`);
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
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>

        {/* Emergency Alert Header */}
        <View style={styles.alertHeader}>
          <View style={styles.alertIconCircle}>
            <AuraIcon name="alert-triangle" size={32} color="#DC2626" strokeWidth={2.2} />
          </View>
          <Text style={styles.title}>Emergency Medical Assistance</Text>
          <Text style={styles.warningText}>
            If you are experiencing acute chest pain, severe shortness of breath, sudden numbness, or signs of stroke, please call emergency services immediately.
          </Text>
        </View>

        {/* Emergency Call Buttons */}
        <Text style={styles.sectionHeading}>Direct Emergency Dispatchers</Text>

        <View style={styles.callButtonsContainer}>
          {/* Tunisia Emergency Numbers */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('190')}
            activeOpacity={0.8}
          >
            <View style={styles.countryFlagBadge}>
              <Text style={{ fontSize: 18 }}>🇹🇳</Text>
            </View>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>Tunisia: 190 SAMU</Text>
              <Text style={styles.callBtnSub}>Urgence Médicale (SAMU Tunisie)</Text>
            </View>
            <View style={styles.callPill}>
              <AuraIcon name="phone" size={13} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.callPillText}>Call 190</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('198')}
            activeOpacity={0.8}
          >
            <View style={styles.countryFlagBadge}>
              <Text style={{ fontSize: 18 }}>🇹🇳</Text>
            </View>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>Tunisia: 198 Protection Civile</Text>
              <Text style={styles.callBtnSub}>Pompiers & Secours d'Urgence</Text>
            </View>
            <View style={styles.callPill}>
              <AuraIcon name="phone" size={13} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.callPillText}>Call 198</Text>
            </View>
          </TouchableOpacity>

          {/* France / Europe */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('15')}
            activeOpacity={0.8}
          >
            <View style={styles.countryFlagBadge}>
              <Text style={{ fontSize: 18 }}>🇫🇷</Text>
            </View>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>France & Europe: 15 / 112</Text>
              <Text style={styles.callBtnSub}>Urgences Médicales SAMU</Text>
            </View>
            <View style={styles.callPill}>
              <AuraIcon name="phone" size={13} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.callPillText}>Call 15</Text>
            </View>
          </TouchableOpacity>

          {/* USA / Canada */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('911')}
            activeOpacity={0.8}
          >
            <View style={styles.countryFlagBadge}>
              <Text style={{ fontSize: 18 }}>🇺🇸</Text>
            </View>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>USA & Canada: 911</Text>
              <Text style={styles.callBtnSub}>National Emergency Dispatch</Text>
            </View>
            <View style={styles.callPill}>
              <AuraIcon name="phone" size={13} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.callPillText}>Call 911</Text>
            </View>
          </TouchableOpacity>

          {/* UK */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('999')}
            activeOpacity={0.8}
          >
            <View style={styles.countryFlagBadge}>
              <Text style={{ fontSize: 18 }}>🇬🇧</Text>
            </View>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>United Kingdom: 999</Text>
              <Text style={styles.callBtnSub}>Emergency Ambulance & Police</Text>
            </View>
            <View style={styles.callPill}>
              <AuraIcon name="phone" size={13} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.callPillText}>Call 999</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Ad Suppression & Safety Policy */}
        <View style={styles.safetyPolicyCard}>
          <AuraIcon name="shield-check" size={18} color="#0D9488" strokeWidth={2} />
          <Text style={styles.safetyPolicyText}>
            Medical Emergency Safety Protocol: All commercial advertising, promotions, and paywalls are strictly suppressed during emergency distress mode.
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
    maxWidth: 960,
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
    marginBottom: 24,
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
  countryFlagBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnTextContainer: {
    flex: 1,
  },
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
