import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useProfileStore } from '../../src/store/profileStore';
import { useAuthStore } from '../../src/store/authStore';
import { apiClient } from '../../src/services/apiClient';
import { getLocalDateISO } from '../../src/utils/date';
import AuraIcon from '../../src/components/AuraIcon';
import {
  PatternKey,
  ArchetypeProfile,
  getLocalizedQuestions,
  getLocalizedArchetype,
  getAxisLabel,
  findArchetypeBySaved,
} from '../../src/features/constitutionData';

export default function ConstitutionScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { profile, fetchProfile, saveProfile } = useProfileStore();
  const { isAuthenticated, canAccessChat, fullName } = useAuthStore();

  const questions = getLocalizedQuestions(i18n.language);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [needsBaselineSetup, setNeedsBaselineSetup] = useState<boolean>(false);
  const [setupDob, setSetupDob] = useState<string>('');
  const [setupSex, setSetupSex] = useState<'female' | 'male' | 'other'>('female');
  const [showResults, setShowResults] = useState<boolean>(false);

  const [computedResult, setComputedResult] = useState<{
    primaryKey: PatternKey;
    axes: Array<{ label: string; key: PatternKey; pct: number; color: string }>;
    pendingLifestyle?: Record<string, any>;
  } | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
    }
  }, [isAuthenticated]);

  const savedConstitutionTitle = profile?.lifestyle?.tcm_constitution;
  const savedConstitutionKey = profile?.lifestyle?.tcm_constitution_key;
  const savedAxes = profile?.lifestyle?.constitution_scores;

  useEffect(() => {
    if (
      (savedConstitutionTitle || savedConstitutionKey) &&
      Array.isArray(savedAxes) &&
      savedAxes.length > 0 &&
      Object.keys(answers).length === 0 &&
      !showResults &&
      !computedResult
    ) {
      const matched = findArchetypeBySaved(savedConstitutionTitle, savedConstitutionKey, i18n.language);
      setComputedResult({ primaryKey: matched.key, axes: savedAxes });
      setShowResults(true);
    }
  }, [savedConstitutionTitle, savedConstitutionKey]);

  const currentQuestion = questions[stepIndex];

  const computeAndPersist = async (finalAnswers: Record<string, number>) => {
    const raw: Record<PatternKey, number> = {
      balanced: 0,
      qi_deficiency: 0,
      yang_deficiency: 0,
      yin_deficiency: 0,
      phlegm_dampness: 0,
      qi_stagnation: 0,
      blood_stasis: 0,
    };

    questions.forEach((q) => {
      const optIdx = finalAnswers[q.id];
      if (optIdx !== undefined && q.options[optIdx]) {
        const sc = q.options[optIdx].scores;
        (Object.keys(sc) as PatternKey[]).forEach((k) => {
          raw[k] = (raw[k] || 0) + (sc[k] || 0);
        });
      }
    });

    const imbalanceKeys: PatternKey[] = [
      'qi_deficiency',
      'yang_deficiency',
      'yin_deficiency',
      'phlegm_dampness',
      'qi_stagnation',
      'blood_stasis',
    ];
    let topImbalance: PatternKey = 'qi_deficiency';
    let maxScore = -1;
    imbalanceKeys.forEach((k) => {
      if (raw[k] > maxScore) {
        maxScore = raw[k];
        topImbalance = k;
      }
    });

    const primaryKey: PatternKey =
      raw.balanced >= 15 && maxScore <= 6 ? 'balanced' : topImbalance;

    const scalePct = (val: number, maxRef: number) =>
      Math.min(100, Math.max(12, Math.round((val / maxRef) * 100)));

    const axes = [
      { label: getAxisLabel('qi_deficiency', i18n.language), key: 'qi_deficiency' as PatternKey, pct: scalePct(raw.qi_deficiency, 12), color: '#D97706' },
      { label: getAxisLabel('yang_deficiency', i18n.language), key: 'yang_deficiency' as PatternKey, pct: scalePct(raw.yang_deficiency, 10), color: '#0369A1' },
      { label: getAxisLabel('qi_stagnation', i18n.language), key: 'qi_stagnation' as PatternKey, pct: scalePct(raw.qi_stagnation, 11), color: '#7C3AED' },
      { label: getAxisLabel('phlegm_dampness', i18n.language), key: 'phlegm_dampness' as PatternKey, pct: scalePct(raw.phlegm_dampness, 11), color: '#0F766E' },
      { label: getAxisLabel('yin_deficiency', i18n.language), key: 'yin_deficiency' as PatternKey, pct: scalePct(raw.yin_deficiency, 12), color: '#E11D48' },
      { label: getAxisLabel('balanced', i18n.language), key: 'balanced' as PatternKey, pct: scalePct(raw.balanced, 27), color: '#059669' },
    ];

    const primary: ArchetypeProfile = getLocalizedArchetype(primaryKey, i18n.language);
    const mergedLifestyle = {
      ...(profile?.lifestyle || {}),
      tcm_constitution: primary.title,
      tcm_constitution_key: primaryKey,
      constitution_scores: axes,
      constitution_updated_at: getLocalDateISO(),
    };

    setComputedResult({ primaryKey, axes, pendingLifestyle: mergedLifestyle });
    setShowResults(true);
    setSaveError(null);
    setNeedsBaselineSetup(false);

    if (!isAuthenticated) {
      setSaveError(t('constitutionUi.syncSignInErr'));
      return;
    }

    setSaving(true);
    setSavedSuccess(false);
    try {
      await apiClient.patchProfile({ lifestyle: mergedLifestyle });
      await fetchProfile();
      setSavedSuccess(true);
    } catch (err: any) {
      setSavedSuccess(false);
      if (err?.status === 404) {
        setNeedsBaselineSetup(true);
      } else {
        setSaveError(err?.message || t('constitutionUi.syncErr'));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBaselineAndSync = async () => {
    if (!computedResult?.pendingLifestyle) return;
    const cleanDob = setupDob.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      setSaveError(t('constitutionUi.dobErr'));
      return;
    }
    setSaving(true);
    setSaveError(null);
    const ok = await saveProfile({
      first_name: fullName ? fullName.split(' ')[0] : undefined,
      birth_date: cleanDob,
      sex: setupSex,
      conditions: [],
      allergies: [],
      medications: [],
      lifestyle: computedResult.pendingLifestyle,
      goals: [],
    });
    setSaving(false);
    if (ok) {
      setNeedsBaselineSetup(false);
      setSavedSuccess(true);
    } else {
      const storeErr = useProfileStore.getState().error;
      setSaveError(storeErr || t('constitutionUi.profileSaveErr'));
    }
  };

  const handleSelectOption = async (optIndex: number) => {
    const nextAnswers = { ...answers, [currentQuestion.id]: optIndex };
    setAnswers(nextAnswers);

    if (stepIndex < questions.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      await computeAndPersist(nextAnswers);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setStepIndex(0);
    setShowResults(false);
    setSavedSuccess(false);
  };

  if (showResults && computedResult) {
    const primary = getLocalizedArchetype(computedResult.primaryKey, i18n.language);
    const { axes } = computedResult;
    return (
      <SafeAreaView style={styles.safeContainer}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.75}>
              <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.backBtnText}>{t('common.back')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.retakeBtn} onPress={handleRetake} activeOpacity={0.8}>
              <AuraIcon name="refresh-cw" size={13} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.retakeBtnText}>{t('constitutionUi.retakeBtn')}</Text>
            </TouchableOpacity>
          </View>

          {/* Hero Archetype Card */}
          <View style={styles.resultHeroCard}>
            <View style={styles.resultHeaderBadges}>
              <View style={[styles.archetypePill, { backgroundColor: primary.badgeBg }]}>
                <AuraIcon name="compass" size={13} color={primary.badgeColor} strokeWidth={2.2} />
                <Text style={[styles.archetypePillText, { color: primary.badgeColor }]}>
                  {t('constitutionUi.primaryPatternPrefix')} • {primary.tcmName.toUpperCase()}
                </Text>
              </View>
              {saving ? (
                <ActivityIndicator size="small" color="#0D9488" />
              ) : savedSuccess ? (
                <View style={styles.savedChip}>
                  <AuraIcon name="check-circle" size={12} color="#15803D" strokeWidth={2.2} />
                  <Text style={styles.savedChipText}>{t('constitutionUi.syncedChip')}</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.resultTitle}>{primary.title}</Text>
            <Text style={styles.resultSummary}>{primary.summary}</Text>

            {saveError && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: '#FEF2F2',
                  borderWidth: 1,
                  borderColor: '#FECACA',
                  borderRadius: 10,
                  padding: 10,
                  marginTop: 12,
                }}
              >
                <AuraIcon name="alert-triangle" size={14} color="#DC2626" strokeWidth={2} />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: '#B91C1C' }}>
                  {saveError}
                </Text>
              </View>
            )}

            {needsBaselineSetup && (
              <View
                style={{
                  backgroundColor: '#F0FDFA',
                  borderWidth: 1,
                  borderColor: '#99F6E4',
                  borderRadius: 14,
                  padding: 14,
                  marginTop: 14,
                  gap: 10,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0F766E' }}>
                  {t('constitutionUi.setupTitle')}
                </Text>
                <Text style={{ fontSize: 12, color: '#334155', lineHeight: 17 }}>
                  {t('constitutionUi.setupDesc')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TextInput
                    style={{
                      flex: 1,
                      backgroundColor: '#FFFFFF',
                      borderWidth: 1,
                      borderColor: '#CBD5E1',
                      borderRadius: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      fontSize: 13,
                      color: '#0F172A',
                    }}
                    placeholder={t('constitutionUi.dobPlaceholder')}
                    value={setupDob}
                    onChangeText={setSetupDob}
                  />
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {(['female', 'male', 'other'] as const).map((sx) => (
                      <TouchableOpacity
                        key={sx}
                        onPress={() => setSetupSex(sx)}
                        style={{
                          paddingHorizontal: 10,
                          justifyContent: 'center',
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: setupSex === sx ? '#0D9488' : '#CBD5E1',
                          backgroundColor: setupSex === sx ? '#0D9488' : '#FFFFFF',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: setupSex === sx ? '#FFFFFF' : '#475569',
                          }}
                        >
                          {sx === 'female' ? t('constitutionUi.sexF') : sx === 'male' ? t('constitutionUi.sexM') : t('constitutionUi.sexOther')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <TouchableOpacity
                  onPress={handleSaveBaselineAndSync}
                  disabled={saving}
                  style={{
                    backgroundColor: '#0D9488',
                    paddingVertical: 11,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                    {saving ? t('constitutionUi.savingText') : t('constitutionUi.saveSyncBtn')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Multi-Axis Constitutional Spectrum */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <AuraIcon name="bar-chart" size={17} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.cardTitle}>{t('constitutionUi.distributionTitle')}</Text>
            </View>
            <Text style={styles.cardSub}>
              {t('constitutionUi.distributionSub')}
            </Text>

            <View style={styles.axesList}>
              {axes.map((ax) => (
                <View key={ax.key} style={styles.axisRow}>
                  <View style={styles.axisLabelRow}>
                    <Text style={styles.axisLabel}>{getAxisLabel(ax.key, i18n.language)}</Text>
                    <Text style={[styles.axisPct, { color: ax.color }]}>{ax.pct}%</Text>
                  </View>
                  <View style={styles.axisTrack}>
                    <View
                      style={[
                        styles.axisFill,
                        { width: `${ax.pct}%`, backgroundColor: ax.color },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Dual Correlates */}
          <View style={styles.modernCard}>
            <View style={styles.boxHeader}>
              <AuraIcon name="microscope" size={15} color="#0369A1" strokeWidth={2.2} />
              <Text style={styles.modernLabel}>{t('constitutionUi.modernCorrelatesHead')}</Text>
            </View>
            <Text style={styles.boxBody}>{primary.modernCorrelate}</Text>
          </View>

          <View style={styles.tcmCard}>
            <View style={styles.boxHeader}>
              <AuraIcon name="compass" size={15} color="#B45309" strokeWidth={2.2} />
              <Text style={styles.tcmLabel}>{t('constitutionUi.tcmStrategyHead')}</Text>
            </View>
            <Text style={styles.boxBody}>{primary.tcmStrategy}</Text>
          </View>

          {/* Thermal Nutrition Plan */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <AuraIcon name="leaf" size={17} color="#059669" strokeWidth={2.2} />
              <Text style={styles.cardTitle}>{t('constitutionUi.nutritionTitle')}</Text>
            </View>

            <View style={styles.foodGrid}>
              <View style={styles.foodColFavor}>
                <Text style={[styles.foodColTitle, { color: '#065F46' }]}>{t('constitutionUi.favorDailyHead')}</Text>
                {primary.favorFoods.map((f, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <AuraIcon name="check" size={12} color="#059669" strokeWidth={2.5} />
                    <Text style={styles.foodText}>{f}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.foodColAvoid}>
                <Text style={[styles.foodColTitle, { color: '#991B1B' }]}>{t('constitutionUi.minimizeHead')}</Text>
                {primary.minimizeFoods.map((f, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <AuraIcon name="x" size={12} color="#DC2626" strokeWidth={2.5} />
                    <Text style={styles.foodText}>{f}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.acupointBanner}>
              <AuraIcon name="sparkles" size={14} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.acupointText}>{t('constitutionUi.acupointsPrefix')}: {primary.acupoints}</Text>
            </View>
          </View>

          {/* CTA */}
          <TouchableOpacity
            style={styles.consultBtn}
            onPress={() => {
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
                params: { initialPrompt: primary.promptQuery },
              });
            }}
            activeOpacity={0.85}
          >
            <AuraIcon name="message-circle" size={16} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={styles.consultBtnText}>{t('constitutionUi.consultBtn')}</Text>
            <AuraIcon name="arrow-right" size={15} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const progressPct = Math.round(((stepIndex + 1) / questions.length) * 100);

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              if (stepIndex > 0) setStepIndex(stepIndex - 1);
              else router.back();
            }}
            activeOpacity={0.75}
          >
            <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.backBtnText}>
              {stepIndex > 0 ? t('constitutionUi.prevQuestion') : t('common.back')}
            </Text>
          </TouchableOpacity>

          <Text style={styles.stepCounter}>
            {t('constitutionUi.stepCounter', { current: stepIndex + 1, total: questions.length })}
          </Text>
        </View>

        {/* Progress Bar */}
        <View style={styles.quizProgressTrack}>
          <View style={[styles.quizProgressFill, { width: `${progressPct}%` }]} />
        </View>

        <View style={styles.quizCard}>
          <View style={styles.dimensionPill}>
            <AuraIcon name="compass" size={13} color="#0F766E" strokeWidth={2.2} />
            <Text style={styles.dimensionText}>{currentQuestion.dimension}</Text>
          </View>

          <Text style={styles.questionPrompt}>{currentQuestion.prompt}</Text>

          <View style={styles.optionsList}>
            {currentQuestion.options.map((opt, idx) => {
              const selected = answers[currentQuestion.id] === idx;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[styles.optionCard, selected && styles.optionCardSelected]}
                  onPress={() => handleSelectOption(idx)}
                  activeOpacity={0.8}
                >
                  {opt.tongueSwatch && (
                    <View
                      style={[
                        styles.tonguePreview,
                        { backgroundColor: opt.tongueSwatch },
                      ]}
                    />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, selected && { color: '#0F766E' }]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.optionSub}>{opt.sub}</Text>
                  </View>
                  <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
                    {selected && <View style={styles.radioDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.infoFooter}>
          <AuraIcon name="shield-check" size={15} color="#0D9488" strokeWidth={2} />
          <Text style={styles.infoFooterText}>
            {t('constitutionUi.setupDesc')}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'web' ? 20 : 12,
    paddingBottom: 40,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backBtnText: { fontSize: 14, fontWeight: '700', color: '#0D9488' },
  stepCounter: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  retakeBtnText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  quizProgressTrack: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 20,
  },
  quizProgressFill: {
    height: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 4,
  },
  quizCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    marginBottom: 16,
  },
  dimensionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 12,
  },
  dimensionText: { fontSize: 11, fontWeight: '800', color: '#0F766E' },
  questionPrompt: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    lineHeight: 28,
    marginBottom: 20,
  },
  optionsList: { gap: 12 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  optionCardSelected: {
    backgroundColor: '#F0FDFA',
    borderColor: '#0D9488',
  },
  tonguePreview: {
    width: 28,
    height: 36,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  optionLabel: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 3 },
  optionSub: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: { borderColor: '#0D9488' },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#0D9488' },
  infoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  infoFooterText: { flex: 1, fontSize: 12, color: '#64748B', lineHeight: 17 },
  resultHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  resultHeaderBadges: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  archetypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  archetypePillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  savedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  savedChipText: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  resultTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  resultSummary: { fontSize: 14, color: '#475569', lineHeight: 21 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  cardSub: { fontSize: 12, color: '#64748B', marginBottom: 14 },
  axesList: { gap: 12 },
  axisRow: { gap: 5 },
  axisLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  axisLabel: { fontSize: 13, fontWeight: '700', color: '#334155' },
  axisPct: { fontSize: 12, fontWeight: '800' },
  axisTrack: {
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  axisFill: { height: '100%', borderRadius: 4 },
  modernCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    marginBottom: 12,
  },
  tcmCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 14,
  },
  boxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  modernLabel: { fontSize: 11, fontWeight: '800', color: '#0369A1', letterSpacing: 0.4 },
  tcmLabel: { fontSize: 11, fontWeight: '800', color: '#B45309', letterSpacing: 0.4 },
  boxBody: { fontSize: 13, color: '#334155', lineHeight: 20 },
  foodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  foodColFavor: {
    flex: 1,
    minWidth: 210,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 6,
  },
  foodColAvoid: {
    flex: 1,
    minWidth: 210,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 6,
  },
  foodColTitle: { fontSize: 11, fontWeight: '800', marginBottom: 2 },
  bulletRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  foodText: { flex: 1, fontSize: 12, color: '#334155', lineHeight: 17 },
  acupointBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDFA',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  acupointText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#0F766E' },
  consultBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 15,
    borderRadius: 14,
  },
  consultBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
