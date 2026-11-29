import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { useAuthStore } from '../../src/store/authStore';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [question, setQuestion] = useState('');
  const { canAccessChat } = useAuthStore();

  const handleAsk = (queryText?: string) => {
    const textToSend = queryText || question;
    if (!textToSend.trim()) return;

    if (!canAccessChat) {
      router.push('/(auth)/onboarding');
      return;
    }

    router.push({
      pathname: '/chat/new',
      params: { initialPrompt: textToSend },
    });
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Brand Top Header */}
        <View style={styles.brandHeader}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <Text style={{ fontSize: 20 }}>🌿</Text>
            </View>
            <View>
              <Text style={styles.brandTitle}>AuraHealth</Text>
              <Text style={styles.brandTagline}>Integrative Health Intelligence</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.profilePillBtn}
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.8}
          >
            <Text style={styles.profilePillText}>👤 Sarah</Text>
          </TouchableOpacity>
        </View>

        {/* Discreet Medical Disclaimer Banner */}
        <View style={styles.disclaimerBanner}>
          <Text style={styles.disclaimerText}>
            ℹ️ AuraHealth provides educational health information. Non-diagnostic & non-prescriptive.
          </Text>
        </View>

        {/* Hero Greeting */}
        <View style={styles.heroGreeting}>
          <Text style={styles.greetingTitle}>How are you feeling today?</Text>
          <Text style={styles.greetingSub}>
            Explore symptoms or biomarker questions through Functional Medicine & TCM perspectives.
          </Text>
        </View>

        {/* Search & Prompt Card */}
        <View style={styles.searchCard}>
          <TextInput
            style={styles.searchInput}
            placeholder="Ask a question or describe your symptoms..."
            placeholderTextColor="#94A3B8"
            value={question}
            onChangeText={setQuestion}
            multiline
            returnKeyType="send"
            onSubmitEditing={() => {
              if (Platform.OS === 'web') {
                handleAsk();
              }
            }}
            onKeyPress={(e: any) => {
              if (
                Platform.OS === 'web' &&
                e.nativeEvent?.key === 'Enter' &&
                !e.nativeEvent?.shiftKey
              ) {
                e.preventDefault?.();
                handleAsk();
              }
            }}
          />

          <View style={styles.searchCardFooter}>
            <TouchableOpacity
              style={styles.attachReportBtn}
              onPress={() => router.push('/(tabs)/reports')}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 16 }}>📎</Text>
              <Text style={styles.attachReportText}>Attach Lab Panel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.consultBtn, !question.trim() && styles.consultBtnDisabled]}
              onPress={() => handleAsk()}
              disabled={!question.trim()}
              activeOpacity={0.85}
            >
              <Text style={styles.consultBtnText}>Ask Aura ➤</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Fast Action Grid */}
        <Text style={styles.sectionHeading}>Clinical Toolsets</Text>
        <View style={styles.actionGrid}>
          {/* Action 1: Upload Lab Panel */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/reports')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#F0FDFA' }]}>
              <Text style={{ fontSize: 24 }}>📄</Text>
            </View>
            <Text style={styles.actionCardTitle}>Lab Biomarkers</Text>
            <Text style={styles.actionCardSub}>Scan blood panels & track optimal ranges</Text>
          </TouchableOpacity>

          {/* Action 2: Fatigue & Thyroid Protocol */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => handleAsk('What are root causes of persistent morning fatigue from functional and TCM perspectives?')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#FEF3C7' }]}>
              <Text style={{ fontSize: 24 }}>⚡</Text>
            </View>
            <Text style={styles.actionCardTitle}>Energy & Thyroid</Text>
            <Text style={styles.actionCardSub}>Morning lethargy & metabolic vitality</Text>
          </TouchableOpacity>

          {/* Action 3: Sleep & Cortisol Rhythms */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => handleAsk('How can I optimize deep restorative sleep and stop waking up at 3am?')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#EDE9FE' }]}>
              <Text style={{ fontSize: 24 }}>🌙</Text>
            </View>
            <Text style={styles.actionCardTitle}>Deep Sleep</Text>
            <Text style={styles.actionCardSub}>Circadian cortisol & 3am awakening</Text>
          </TouchableOpacity>

          {/* Action 4: Gut & Inflammation */}
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => handleAsk('What are integrative strategies for post-meal bloating and systemic inflammation?')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#DCFCE7' }]}>
              <Text style={{ fontSize: 24 }}>🍵</Text>
            </View>
            <Text style={styles.actionCardTitle}>Gut & Digestion</Text>
            <Text style={styles.actionCardSub}>Microbiome barrier & Spleen Qi</Text>
          </TouchableOpacity>
        </View>

        {/* Suggested Consultation Topics */}
        <Text style={[styles.sectionHeading, { marginTop: 24 }]}>Popular Inquiries</Text>
        <View style={styles.chipGrid}>
          {[
            'Ferritin vs Hemoglobin in chronic fatigue',
            'Spleen Qi deficiency diet in TCM',
            'Vitamin D3 and K2 cofactors',
            'Subclinical TSH elevation (3.5 - 4.5 mIU/L)',
          ].map((chip, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.topicChip}
              onPress={() => handleAsk(chip)}
              activeOpacity={0.7}
            >
              <Text style={styles.topicChipText}>💡 {chip}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Emergency Assistance Access Banner */}
        <TouchableOpacity
          style={styles.emergencyBanner}
          onPress={() => router.push('/emergency')}
          activeOpacity={0.85}
        >
          <View style={styles.emergencyIconBox}>
            <Text style={{ fontSize: 18 }}>🚨</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.emergencyTitle}>In Urgent Medical Need?</Text>
            <Text style={styles.emergencySub}>One-tap direct access to national emergency dispatchers</Text>
          </View>
          <Text style={styles.emergencyArrow}>→</Text>
        </TouchableOpacity>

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
  brandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  brandTagline: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
  },
  profilePillBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  profilePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  disclaimerBanner: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  disclaimerText: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 16,
    textAlign: 'center',
  },
  heroGreeting: {
    marginBottom: 18,
  },
  greetingTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  greetingSub: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
  },
  searchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  searchInput: {
    fontSize: 15,
    color: '#0F172A',
    minHeight: 70,
    textAlignVertical: 'top',
    lineHeight: 22,
    marginBottom: 12,
  },
  searchCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  attachReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  attachReportText: {
    fontSize: 13,
    color: '#0D9488',
    fontWeight: '600',
  },
  consultBtn: {
    backgroundColor: '#0D9488',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  consultBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  consultBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  actionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  actionCardSub: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  chipGrid: {
    gap: 8,
    marginBottom: 24,
  },
  topicChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  topicChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  emergencyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  emergencyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B91C1C',
  },
  emergencySub: {
    fontSize: 12,
    color: '#991B1B',
    marginTop: 1,
  },
  emergencyArrow: {
    fontSize: 18,
    fontWeight: '700',
    color: '#B91C1C',
  },
});
