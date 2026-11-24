import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../src/theme/colors';
import { Typography } from '../src/theme/typography';

export default function EmergencyScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const handleCall = (phoneNumber: string) => {
    Linking.openURL(`tel:${phoneNumber}`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.alertHeader}>
          <Text style={styles.alertIcon}>🚨</Text>
          <Text style={[Typography.h1, styles.title]}>{t('emergency.title')}</Text>
          <Text style={[Typography.body, styles.warningText]}>
            {t('emergency.warning')}
          </Text>
        </View>

        <View style={styles.callButtonsContainer}>
          {/* Tunisia Emergency Numbers */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('190')}
          >
            <Text style={styles.callBtnFlag}>🇹🇳</Text>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>Tunisia: 190 SAMU</Text>
              <Text style={styles.callBtnSub}>Urgence Médicale (SAMU)</Text>
            </View>
            <Text style={styles.callBtnArrow}>📞 Call</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('198')}
          >
            <Text style={styles.callBtnFlag}>🇹🇳</Text>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>Tunisia: 198 Protection Civile</Text>
              <Text style={styles.callBtnSub}>Pompiers & Secours d'Urgence</Text>
            </View>
            <Text style={styles.callBtnArrow}>📞 Call</Text>
          </TouchableOpacity>

          {/* France / Europe */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('15')}
          >
            <Text style={styles.callBtnFlag}>🇫🇷</Text>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>France: 15 SAMU</Text>
              <Text style={styles.callBtnSub}>Urgences Médicales (ou 112)</Text>
            </View>
            <Text style={styles.callBtnArrow}>📞 Call</Text>
          </TouchableOpacity>

          {/* USA / Canada */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('911')}
          >
            <Text style={styles.callBtnFlag}>🇺🇸</Text>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>USA: 911</Text>
              <Text style={styles.callBtnSub}>All Emergency Services</Text>
            </View>
            <Text style={styles.callBtnArrow}>📞 Call</Text>
          </TouchableOpacity>

          {/* UK */}
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall('999')}
          >
            <Text style={styles.callBtnFlag}>🇬🇧</Text>
            <View style={styles.callBtnTextContainer}>
              <Text style={styles.callBtnTitle}>UK: 999</Text>
              <Text style={styles.callBtnSub}>Emergency Services</Text>
            </View>
            <Text style={styles.callBtnArrow}>📞 Call</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.dismissBtn}
          onPress={() => router.back()}
        >
          <Text style={styles.dismissBtnText}>Return to App</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FEF2F2',
  },
  scroll: {
    padding: 24,
  },
  alertHeader: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 16,
  },
  alertIcon: {
    fontSize: 54,
    marginBottom: 16,
  },
  title: {
    color: Colors.dangerDark,
    textAlign: 'center',
    marginBottom: 12,
  },
  warningText: {
    color: '#7F1D1D',
    textAlign: 'center',
    lineHeight: 22,
  },
  callButtonsContainer: {
    gap: 12,
    marginBottom: 32,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: Colors.danger,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  callBtnFlag: {
    fontSize: 28,
    marginRight: 14,
  },
  callBtnTextContainer: {
    flex: 1,
  },
  callBtnTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  callBtnSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  callBtnArrow: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.danger,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  dismissBtn: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  dismissBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textMuted,
  },
});
