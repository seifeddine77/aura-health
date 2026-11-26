import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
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

    // Navigate to chat with prompt parameter
    router.push({
      pathname: '/chat/new',
      params: { initialPrompt: textToSend },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Discreet Medical Disclaimer Banner (Mandatory F5) */}
        <View style={styles.disclaimerBanner}>
          <Text style={styles.disclaimerText}>
            ℹ️ {t('common.disclaimer')}
          </Text>
        </View>

        {/* Header Greeting */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[Typography.h1, styles.greeting]}>{t('home.greeting')}</Text>
            <TouchableOpacity
              style={styles.headerLoginBtn}
              onPress={() => router.push('/(auth)/login')}
            >
              <Text style={styles.headerLoginBtnText}>👤 Connexion</Text>
            </TouchableOpacity>
          </View>
          <Text style={[Typography.body, styles.subtitle]}>
            Explore your health through modern functional and traditional perspectives.
          </Text>
        </View>

        {/* Input Card */}
        <View style={styles.inputCard}>
          <TextInput
            style={styles.textInput}
            placeholder={t('home.askPlaceholder')}
            placeholderTextColor={Colors.textMuted}
            value={question}
            onChangeText={setQuestion}
            multiline
          />
          <TouchableOpacity
            style={[styles.askBtn, !question.trim() ? styles.askBtnDisabled : null]}
            onPress={() => handleAsk()}
            disabled={!question.trim()}
          >
            <Text style={styles.askBtnText}>Ask Aura</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Scan Lab Report Button */}
        <TouchableOpacity
          style={styles.scanBanner}
          onPress={() => router.push('/(tabs)/reports')}
        >
          <View style={styles.scanIconBox}>
            <Text style={{ fontSize: 24 }}>📄</Text>
          </View>
          <View style={styles.scanTextBox}>
            <Text style={styles.scanTitle}>{t('home.scanReport')}</Text>
            <Text style={styles.scanSubtitle}>Upload PDF or photo of blood work & lab results</Text>
          </View>
        </TouchableOpacity>

        {/* Suggested Topics / Chips */}
        <View style={styles.suggestionsContainer}>
          <Text style={[Typography.h3, styles.sectionTitle]}>
            {t('home.suggestionsTitle')}
          </Text>
          <View style={styles.chipGrid}>
            {[
              t('home.chip1'),
              t('home.chip2'),
              t('home.chip3'),
              t('home.chip4'),
            ].map((chip, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.chip}
                onPress={() => handleAsk(chip)}
              >
                <Text style={styles.chipText}>💡 {chip}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Emergency Access Pill */}
        <TouchableOpacity
          style={styles.emergencyPill}
          onPress={() => router.push('/emergency')}
        >
          <Text style={styles.emergencyPillText}>
            🚨 In distress? Tap for Emergency Assistance
          </Text>
        </TouchableOpacity>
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
    padding: 20,
  },
  disclaimerBanner: {
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 16,
  },
  header: {
    marginBottom: 20,
  },
  headerLoginBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerLoginBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  greeting: {
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    color: Colors.textMuted,
  },
  inputCard: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 16,
  },
  textInput: {
    minHeight: 80,
    fontSize: 15,
    color: Colors.text,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  askBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  askBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  askBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  scanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#CCFBF1',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  scanIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  scanTextBox: {
    flex: 1,
  },
  scanTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginBottom: 2,
  },
  scanSubtitle: {
    fontSize: 12,
    color: Colors.primaryDark,
    opacity: 0.8,
  },
  suggestionsContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: Colors.text,
    marginBottom: 12,
  },
  chipGrid: {
    flexDirection: 'column',
    gap: 8,
  },
  chip: {
    backgroundColor: Colors.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  emergencyPill: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 8,
    marginBottom: 20,
  },
  emergencyPillText: {
    color: Colors.dangerDark,
    fontSize: 13,
    fontWeight: '700',
  },
});
