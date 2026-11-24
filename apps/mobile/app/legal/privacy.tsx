import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>

        <Text style={[Typography.h1, styles.title]}>Privacy Policy</Text>
        <Text style={styles.effectiveDate}>Effective Date: November 24, 2026</Text>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>1. Our Commitment to Health Privacy</Text>
          <Text style={[Typography.body, styles.text]}>
            AuraHealth is built on strict data minimization and user sovereignty. We treat all personal health
            profiles, symptom queries, and lab documents as sensitive health data. We never sell your data,
            never train open commercial AI models on your private messages, and never share health information
            with advertisers.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>2. Legal Compliance Framework</Text>
          <Text style={[Typography.body, styles.text]}>
            We adhere strictly to international and regional privacy regulations:
            {'\n'}• **EU General Data Protection Regulation (GDPR)** (Articles 6, 9, 17, and 20)
            {'\n'}• **Tunisia Organic Law No. 2004-63** concerning personal data protection (INPDP)
            {'\n'}• **FTC Health Breach Notification Rule** (United States)
            {'\n'}• **EU Artificial Intelligence Act** (Transparency requirements: informing users that they are interacting with an artificial intelligence system).
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>3. Data We Collect & Explicit Consents</Text>
          <Text style={[Typography.body, styles.text]}>
            We only process health data with your explicit, timestamped consent:
            {'\n'}• **Health Profile**: Date of birth, biological sex, optional height, weight, allergies, medications, and conditions.
            {'\n'}• **Lab Reports**: Documents uploaded by you for biomarker normalization.
            {'\n'}• **Conversations**: Encrypted messages stored with Row-Level Security (RLS).
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>4. Security & Encryption at Rest</Text>
          <Text style={[Typography.body, styles.text]}>
            All communications are encrypted using TLS 1.3 in transit and AES-256 at rest. Database records
            enforce PostgreSQL Row-Level Security (RLS), guaranteeing that each user can only ever access their own data.
            Application logs scrub all health PII and message bodies.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>5. Your Rights: Export & Erasure</Text>
          <Text style={[Typography.body, styles.text]}>
            You have full autonomy over your records:
            {'\n'}• **Data Portability**: Download your complete JSON health bundle at any time via Profile settings.
            {'\n'}• **Right to Erasure**: Deleting your account revokes access instantly and triggers a complete cascade purge of all profiles, messages, and uploaded files within 30 days.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[Typography.h3, styles.sectionTitle]}>6. Contact Data Protection Officer</Text>
          <Text style={[Typography.body, styles.text]}>
            For inquiries regarding your personal data or privacy rights, contact our Data Protection Officer at:
            {'\n'}Email: privacy@aurahealth.ai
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
    padding: 24,
  },
  backBtn: {
    marginBottom: 16,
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
    borderRadius: 14,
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
