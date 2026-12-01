import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Platform,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../src/store/authStore';
import { useProfileStore } from '../../src/store/profileStore';
import { apiClient } from '../../src/services/apiClient';
import { getActiveMeridianInfo } from '../../src/features/tcmClockData';
import { getLocalDateISO } from '../../src/utils/date';
import AuraIcon from '../../src/components/AuraIcon';

interface LabPanelChoice {
  id: string;
  title: string;
  subtitle: string;
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [question, setQuestion] = useState('');
  const { canAccessChat, isAuthenticated, fullName, email, setPremiumStatus, logout } =
    useAuthStore();
  const { profile, fetchProfile } = useProfileStore();

  const [now, setNow] = useState(() => new Date());
  const meridianInfo = getActiveMeridianInfo(now, i18n.language);

  // Live pulse stats
  const [quotaLabel, setQuotaLabel] = useState('5 / 5 Today');
  const [isPremium, setIsPremium] = useState(false);
  const [streakDays, setStreakDays] = useState(0);
  const [loggedToday, setLoggedToday] = useState(false);
  const [latestFlaggedCount, setLatestFlaggedCount] = useState(0);
  const [latestReportId, setLatestReportId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Inline Lab Attach Picker Modal
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [panelChoices, setPanelChoices] = useState<LabPanelChoice[]>([]);
  const [selectedPanel, setSelectedPanel] = useState<LabPanelChoice | null>(null);
  const [loadingPanels, setLoadingPanels] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const loadDashboardData = useCallback(async () => {
    if (!isAuthenticated) {
      setQuotaLabel('Sign in required');
      setStreakDays(0);
      setLoggedToday(false);
      setLatestReportId(null);
      setLatestFlaggedCount(0);
      return;
    }

    setSyncError(null);
    fetchProfile();

    try {
      const quotas = await apiClient.getQuotas();
      if (quotas) {
        const prem = Boolean(quotas.is_premium);
        setIsPremium(prem);
        setPremiumStatus(prem);
        if (prem) {
          setQuotaLabel('Unlimited');
        } else {
          const rem = quotas.messages_remaining_today ?? 5;
          const lim = quotas.messages_limit_today ?? 5;
          setQuotaLabel(`${rem} / ${lim} Today`);
        }
      }
    } catch (err: any) {
      if (err?.status === 401) {
        logout();
        return;
      }
      setSyncError('Unable to refresh live quotas from server.');
    }

    try {
      const checkins = await apiClient.getCheckins();
      if (checkins) {
        setStreakDays(checkins.streak_days || 0);
        const todayStr = getLocalDateISO();
        const hasToday = Array.isArray(checkins.logs)
          ? checkins.logs.some((l: any) => l.checkin_date === todayStr)
          : false;
        setLoggedToday(hasToday);
      }
    } catch (err: any) {
      if (err?.status !== 401) {
        setSyncError((prev) => prev || 'Unable to synchronize daily check-in streak.');
      }
    }

    try {
      const reports = await apiClient.getReports();
      if (Array.isArray(reports) && reports.length > 0) {
        const newest = reports[0];
        setLatestReportId(String(newest.id));
        const flagged = (newest.results || []).filter(
          (r: any) => r.status === 'low' || r.status === 'high'
        ).length;
        setLatestFlaggedCount(flagged);
      } else {
        setLatestReportId(null);
        setLatestFlaggedCount(0);
      }
    } catch (err: any) {
      if (err?.status !== 401) {
        setSyncError((prev) => prev || 'Unable to check latest lab panel status.');
      }
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const displayName =
    profile?.first_name ||
    (fullName ? fullName.split(' ')[0] : null) ||
    (email ? email.split('@')[0] : 'Guest');
  const savedConstitution = profile?.lifestyle?.tcm_constitution;

  const openAttachModal = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    setShowAttachModal(true);
    setLoadingPanels(true);
    try {
      const reps = await apiClient.getReports();
      const mapped: LabPanelChoice[] = Array.isArray(reps)
        ? reps.map((r: any) => ({
            id: String(r.id),
            title: r.raw_extraction?.panel_name || `Lab Panel (${r.report_date})`,
            subtitle: `${r.results?.length || 0} biomarkers • ${r.report_date}`,
          }))
        : [];
      setPanelChoices(mapped);
    } catch {
      setPanelChoices([]);
    } finally {
      setLoadingPanels(false);
    }
  };

  const handleAsk = (queryText?: string) => {
    const textToSend = queryText || question;
    if (!textToSend.trim()) return;

    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    if (!canAccessChat) {
      router.push('/(auth)/onboarding');
      return;
    }

    router.push({
      pathname: '/chat/new',
      params: {
        initialPrompt: textToSend.trim(),
        ...(selectedPanel
          ? { attachReportId: selectedPanel.id, attachReportTitle: selectedPanel.title }
          : {}),
      },
    });
  };

  const formatCountdown = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Brand Top Header */}
        <View style={styles.brandHeader}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <AuraIcon name="leaf" size={22} color="#0D9488" strokeWidth={2.2} />
            </View>
            <View>
              <Text style={styles.brandTitle}>AuraHealth</Text>
              <Text style={styles.brandTagline}>Integrative Health Intelligence</Text>
            </View>
          </View>

          {isAuthenticated ? (
            <TouchableOpacity
              style={styles.profilePillBtn}
              onPress={() => router.push('/(tabs)/profile')}
              activeOpacity={0.8}
            >
              <AuraIcon name="user" size={14} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.profilePillText}>{displayName}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.signInPillBtn}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.8}
            >
              <AuraIcon name="log-in" size={14} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.signInPillText}>Sign In</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Discreet Clinical Disclaimer */}
        <View style={styles.disclaimerBanner}>
          <AuraIcon name="shield-check" size={14} color="#0D9488" strokeWidth={2} />
          <Text style={styles.disclaimerText}>
            Educational health intelligence combining Functional Medicine & TCM. Non-diagnostic and non-prescriptive.
          </Text>
        </View>

        {syncError && (
          <View style={[styles.disclaimerBanner, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
            <AuraIcon name="alert-triangle" size={14} color="#DC2626" strokeWidth={2} />
            <Text style={[styles.disclaimerText, { color: '#B91C1C' }]}>{syncError}</Text>
          </View>
        )}

        {/* Hero Greeting */}
        <View style={styles.heroGreeting}>
          <Text style={styles.greetingTitle}>{t('home.welcomeBack')}, {displayName}</Text>
          <Text style={styles.greetingSub}>{t('common.disclaimer')}</Text>
        </View>

        {/* Health Pulse Strip (3 Real Live Status Cards) */}
        <View style={styles.pulseStrip}>
          <TouchableOpacity
            style={styles.pulseCard}
            onPress={() => router.push('/paywall')}
            activeOpacity={0.8}
          >
            <View style={styles.pulseTop}>
              <AuraIcon name="sparkles" size={14} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.pulseLabel}>{t('home.aiQuotas').toUpperCase()}</Text>
            </View>
            <Text style={styles.pulseValue}>{quotaLabel}</Text>
            <Text style={styles.pulseAction}>{isPremium ? t('home.unlimited') : 'Upgrade'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pulseCard}
            onPress={() =>
              latestReportId
                ? router.push(`/reports/${latestReportId}`)
                : router.push('/(tabs)/reports')
            }
            activeOpacity={0.8}
          >
            <View style={styles.pulseTop}>
              <AuraIcon name="activity" size={14} color="#D97706" strokeWidth={2.2} />
              <Text style={styles.pulseLabel}>{t('home.labAlerts').toUpperCase()}</Text>
            </View>
            <Text
              style={[
                styles.pulseValue,
                {
                  color: !latestReportId
                    ? '#475569'
                    : latestFlaggedCount > 0
                    ? '#D97706'
                    : '#059669',
                },
              ]}
            >
              {!latestReportId
                ? t('home.noCustomLabs')
                : latestFlaggedCount > 0
                ? `${latestFlaggedCount} ${t('home.flagged')}`
                : t('home.balanced')}
            </Text>
            <Text style={styles.pulseAction}>
              {latestReportId ? t('tabs.reports') : t('reports.logManually')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pulseCard}
            onPress={() => router.push('/tools/checkin')}
            activeOpacity={0.8}
          >
            <View style={styles.pulseTop}>
              <AuraIcon name="flame" size={14} color="#059669" strokeWidth={2.2} />
              <Text style={styles.pulseLabel}>{t('home.checkIn').toUpperCase()}</Text>
            </View>
            <Text style={styles.pulseValue}>{streakDays}d</Text>
            <Text style={styles.pulseAction}>
              {loggedToday ? t('home.todayDone') : t('home.logToday')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* AI Consultation Prompt Composer */}
        <View style={styles.searchCard}>
          {selectedPanel && (
            <View style={styles.attachedPillRow}>
              <View style={styles.attachedPill}>
                <AuraIcon name="clipboard" size={12} color="#0F766E" strokeWidth={2.2} />
                <Text style={styles.attachedPillText}>Attached: {selectedPanel.title}</Text>
                <TouchableOpacity onPress={() => setSelectedPanel(null)}>
                  <AuraIcon name="x" size={13} color="#0F766E" strokeWidth={2.4} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          <TextInput
            style={styles.searchInput}
            placeholder={t('home.askPlaceholder')}
            placeholderTextColor="#94A3B8"
            value={question}
            onChangeText={setQuestion}
            multiline
            returnKeyType="send"
            onSubmitEditing={() => {
              if (Platform.OS === 'web') handleAsk();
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
              onPress={openAttachModal}
              activeOpacity={0.75}
            >
              <AuraIcon name="clipboard" size={15} color="#0D9488" strokeWidth={2} />
              <Text style={styles.attachReportText}>
                {selectedPanel ? 'Change Lab Panel' : 'Attach Lab Panel'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.consultBtn, !question.trim() && styles.consultBtnDisabled]}
              onPress={() => handleAsk()}
              disabled={!question.trim()}
              activeOpacity={0.85}
            >
              <Text style={styles.consultBtnText}>Ask Aura</Text>
              <AuraIcon name="send" size={14} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Live Active TCM Meridian Widget */}
        <TouchableOpacity
          style={styles.meridianCard}
          onPress={() => router.push('/tools/organ-clock')}
          activeOpacity={0.88}
        >
          <View style={styles.meridianTop}>
            <View style={styles.meridianLivePill}>
              <View style={styles.liveDot} />
              <Text style={styles.meridianLiveText}>
                LIVE ORGAN CLOCK • {meridianInfo.formattedTime}
              </Text>
            </View>
            <View
              style={[
                styles.elementTag,
                {
                  backgroundColor: meridianInfo.current.elementBg,
                  borderColor: meridianInfo.current.elementBorder,
                },
              ]}
            >
              <Text style={[styles.elementTagText, { color: meridianInfo.current.elementColor }]}>
                {meridianInfo.current.element} Element
              </Text>
            </View>
          </View>

          <View style={styles.meridianBodyRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.meridianTitle}>
                {meridianInfo.current.organ} Window ({meridianInfo.current.timeRange})
              </Text>
              <Text style={styles.meridianSub}>{meridianInfo.current.headline}</Text>
            </View>
            <View style={styles.meridianOpenBtn}>
              <AuraIcon name="clock" size={16} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.meridianOpenText}>Explore</Text>
            </View>
          </View>

          <View style={styles.meridianFooter}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${meridianInfo.progressPercent}%`,
                    backgroundColor: meridianInfo.current.elementColor,
                  },
                ]}
              />
            </View>
            <Text style={styles.shiftCountdown}>
              Next: {meridianInfo.next.organ} in {formatCountdown(meridianInfo.minutesRemaining)}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Interactive Clinical Toolsets Grid */}
        <View style={styles.sectionHeadingRow}>
          <Text style={styles.sectionHeading}>{t('home.clinicalTools')}</Text>
        </View>

        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/tools/constitution')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#FEF3C7' }]}>
              <AuraIcon name="compass" size={22} color="#D97706" strokeWidth={2} />
            </View>
            <Text style={styles.actionCardTitle}>TCM Constitution</Text>
            <Text style={styles.actionCardSub} numberOfLines={2}>
              {savedConstitution
                ? `Saved: ${savedConstitution}`
                : 'Take 9-axis holistic constitutional quiz'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/tools/organ-clock')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#EDE9FE' }]}>
              <AuraIcon name="clock" size={22} color="#7C3AED" strokeWidth={2} />
            </View>
            <Text style={styles.actionCardTitle}>24h Organ Clock</Text>
            <Text style={styles.actionCardSub}>
              Circadian hormones, acupressure & meal windows
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/tools/checkin')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#DCFCE7' }]}>
              <AuraIcon name="trending-up" size={22} color="#059669" strokeWidth={2} />
            </View>
            <Text style={styles.actionCardTitle}>Daily Check-In</Text>
            <Text style={styles.actionCardSub}>
              Track energy, sleep, digestion & live patterns
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/reports')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#F0FDFA' }]}>
              <AuraIcon name="microscope" size={22} color="#0D9488" strokeWidth={2} />
            </View>
            <Text style={styles.actionCardTitle}>Lab Biomarkers</Text>
            <Text style={styles.actionCardSub}>
              Upload blood tests or paste manual markers
            </Text>
          </TouchableOpacity>
        </View>

        {/* Suggested Inquiries */}
        <View style={[styles.sectionHeadingRow, { marginTop: 22 }]}>
          <Text style={styles.sectionHeading}>One-Tap Inquiries</Text>
          <Text style={styles.sectionSubHeading}>Synthesize Functional + TCM insights</Text>
        </View>

        <View style={styles.chipGrid}>
          {[
            { title: 'How do Ferritin reserves and TSH interact for morning energy?', icon: 'zap' as const },
            { title: 'Why do I wake up at 3am with racing thoughts?', icon: 'moon' as const },
            { title: 'Integrative solutions for post-meal bloating & brain fog', icon: 'compass' as const },
            { title: 'Vitamin D3 + K2 & magnesium cofactors for immunity', icon: 'sparkles' as const },
          ].map((chip, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.topicChip}
              onPress={() => handleAsk(chip.title)}
              activeOpacity={0.75}
            >
              <AuraIcon name={chip.icon} size={15} color="#0D9488" strokeWidth={2} />
              <Text style={styles.topicChipText}>{chip.title}</Text>
              <AuraIcon name="chevron-right" size={14} color="#CBD5E1" strokeWidth={2} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Emergency Banner */}
        <TouchableOpacity
          style={styles.emergencyBanner}
          onPress={() => router.push('/emergency')}
          activeOpacity={0.85}
        >
          <View style={styles.emergencyIconBox}>
            <AuraIcon name="alert-triangle" size={18} color="#DC2626" strokeWidth={2.2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.emergencyTitle}>In Urgent Medical Distress?</Text>
            <Text style={styles.emergencySub}>Immediate access to emergency medical numbers</Text>
          </View>
          <AuraIcon name="arrow-right" size={18} color="#DC2626" strokeWidth={2.2} />
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Lab Panel Picker Modal for Home Prompt */}
      <Modal visible={showAttachModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Attach Lab Panel to Inquiry</Text>
              <TouchableOpacity onPress={() => setShowAttachModal(false)}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              Aura will cross-reference exact biomarker values when answering your question.
            </Text>

            {loadingPanels ? (
              <View style={{ padding: 24, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0D9488" />
              </View>
            ) : panelChoices.length === 0 ? (
              <View style={{ padding: 16, alignItems: 'center', gap: 10 }}>
                <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19 }}>
                  You have no saved lab panels yet. Upload a PDF/CSV lab file or enter markers manually first.
                </Text>
                <TouchableOpacity
                  style={{
                    backgroundColor: '#0D9488',
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    borderRadius: 10,
                  }}
                  onPress={() => {
                    setShowAttachModal(false);
                    router.push('/(tabs)/reports');
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                    Go to Lab Reports
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 300 }}>
                {panelChoices.map((p) => {
                  const active = selectedPanel?.id === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[styles.panelOptionCard, active && styles.panelOptionSelected]}
                      onPress={() => {
                        setSelectedPanel(p);
                        setShowAttachModal(false);
                      }}
                    >
                      <AuraIcon name="activity" size={18} color="#0D9488" strokeWidth={2} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.panelOptionTitle}>{p.title}</Text>
                        <Text style={styles.panelOptionSub}>{p.subtitle}</Text>
                      </View>
                      <AuraIcon
                        name={active ? 'check-circle' : 'plus-circle'}
                        size={18}
                        color="#0D9488"
                        strokeWidth={2}
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: '#F8FAFC' },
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
    marginBottom: 14,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
  brandTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A', letterSpacing: -0.3 },
  brandTagline: { fontSize: 12, color: '#0D9488', fontWeight: '600' },
  profilePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  profilePillText: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  signInPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  signInPillText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  disclaimerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  disclaimerText: { flex: 1, fontSize: 11, color: '#475569', lineHeight: 16 },
  heroGreeting: { marginBottom: 16 },
  greetingTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.6,
    marginBottom: 4,
  },
  greetingSub: { fontSize: 14, color: '#64748B', lineHeight: 21 },
  pulseStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  pulseCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pulseTop: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  pulseLabel: { fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 0.4 },
  pulseValue: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 2 },
  pulseAction: { fontSize: 11, fontWeight: '700', color: '#0D9488' },
  searchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  attachedPillRow: { marginBottom: 8 },
  attachedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  attachedPillText: { fontSize: 11, fontWeight: '700', color: '#0F766E' },
  searchInput: {
    fontSize: 15,
    color: '#0F172A',
    minHeight: 68,
    textAlignVertical: 'top',
    lineHeight: 22,
    marginBottom: 10,
  },
  searchCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  attachReportBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  attachReportText: { fontSize: 13, color: '#0D9488', fontWeight: '700' },
  consultBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  consultBtnDisabled: { backgroundColor: '#CBD5E1' },
  consultBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  meridianCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 22,
  },
  meridianTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  meridianLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#10B981' },
  meridianLiveText: { fontSize: 10, fontWeight: '800', color: '#0F766E' },
  elementTag: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  elementTagText: { fontSize: 11, fontWeight: '700' },
  meridianBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  meridianTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  meridianSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  meridianOpenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  meridianOpenText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  meridianFooter: { gap: 5 },
  progressTrack: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
  shiftCountdown: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  sectionHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  sectionHeading: { fontSize: 18, fontWeight: '800', color: '#0F172A', letterSpacing: -0.3 },
  sectionSubHeading: { fontSize: 12, color: '#64748B' },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 },
  actionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  actionIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionCardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 3 },
  actionCardSub: { fontSize: 12, color: '#64748B', lineHeight: 16 },
  chipGrid: { gap: 8, marginBottom: 22 },
  topicChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  topicChipText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#334155' },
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
  emergencyTitle: { fontSize: 14, fontWeight: '700', color: '#B91C1C' },
  emergencySub: { fontSize: 12, color: '#991B1B', marginTop: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    width: '100%',
    maxWidth: 460,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 12, color: '#64748B', marginBottom: 14 },
  panelOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  panelOptionSelected: { backgroundColor: '#F0FDFA', borderColor: '#0D9488' },
  panelOptionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  panelOptionSub: { fontSize: 11, color: '#64748B', marginTop: 2 },
});
