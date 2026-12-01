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
import { useProfileStore } from '../../src/store/profileStore';
import { useAuthStore } from '../../src/store/authStore';
import { apiClient } from '../../src/services/apiClient';
import { getLocalDateISO } from '../../src/utils/date';
import AuraIcon from '../../src/components/AuraIcon';

type PatternKey =
  | 'qi_deficiency'
  | 'yang_deficiency'
  | 'yin_deficiency'
  | 'phlegm_dampness'
  | 'qi_stagnation'
  | 'blood_stasis'
  | 'balanced';

interface QuizOption {
  label: string;
  sub: string;
  scores: Partial<Record<PatternKey, number>>;
  tongueSwatch?: string;
}

interface QuizQuestion {
  id: string;
  dimension: string;
  prompt: string;
  options: QuizOption[];
}

const QUESTIONS: QuizQuestion[] = [
  {
    id: 'energy',
    dimension: 'Vital Qi & Stamina',
    prompt: 'How do your energy levels behave throughout a typical day?',
    options: [
      {
        label: 'Steady & resilient from morning to evening',
        sub: 'Rarely need extra stimulants to function smoothly',
        scores: { balanced: 3 },
      },
      {
        label: 'Low morning drive, tired after meals or speech',
        sub: 'Energy drains rapidly with light physical exertion',
        scores: { qi_deficiency: 3, phlegm_dampness: 1 },
      },
      {
        label: 'Wired or restless late at night despite tiredness',
        sub: 'Unwinding feels difficult once stimulated',
        scores: { yin_deficiency: 2, qi_stagnation: 2 },
      },
    ],
  },
  {
    id: 'temperature',
    dimension: 'Thermal Regulation (Yin / Yang)',
    prompt: 'What is your natural thermal comfort and extremity warmth?',
    options: [
      {
        label: 'Balanced body warmth in normal temperatures',
        sub: 'Hands and feet adapt easily to indoor environments',
        scores: { balanced: 3 },
      },
      {
        label: 'Frequently cold hands, feet, or lower abdomen',
        sub: 'Seek warm drinks and extra layers even indoors',
        scores: { yang_deficiency: 3, qi_deficiency: 1 },
      },
      {
        label: 'Warm palms, soles, or subtle evening flushing',
        sub: 'Prefer cool environments and feel warmer after sunset',
        scores: { yin_deficiency: 3 },
      },
    ],
  },
  {
    id: 'digestion',
    dimension: 'Spleen Qi & Digestive Transit',
    prompt: 'How does your digestion respond 30–90 minutes after eating?',
    options: [
      {
        label: 'Light, settled, and energized post-meal',
        sub: 'Predictable daily transit without distention',
        scores: { balanced: 3 },
      },
      {
        label: 'Bloating, fullness, or post-lunch brain fog',
        sub: 'Iced/raw foods feel heavy or slow down clarity',
        scores: { qi_deficiency: 2, phlegm_dampness: 2 },
      },
      {
        label: 'Acid tendency, fluctuating motility under stress',
        sub: 'Digestion reacts quickly to schedule pressure',
        scores: { qi_stagnation: 3 },
      },
    ],
  },
  {
    id: 'sleep',
    dimension: 'Circadian Rhythm & Shen',
    prompt: 'How consistent is your sleep architecture at night?',
    options: [
      {
        label: 'Fall asleep within 20 min and wake refreshed',
        sub: 'Continuous uninterrupted deep sleep cycles',
        scores: { balanced: 3 },
      },
      {
        label: 'Waking between 1 AM and 3 AM with racing thoughts',
        sub: 'Sigh frequently or feel chest tension before bed',
        scores: { qi_stagnation: 3, blood_stasis: 1 },
      },
      {
        label: 'Light fragmented sleep with thirst or warm sheets',
        sub: 'Mind feels active, early dawn restlessness',
        scores: { yin_deficiency: 3 },
      },
    ],
  },
  {
    id: 'fluids',
    dimension: 'Body Fluids & Heaviness',
    prompt: 'Do you notice fluid retention or morning sluggishness?',
    options: [
      {
        label: 'Alert within 20 minutes of waking, clear head',
        sub: 'Muscles feel light and responsive',
        scores: { balanced: 3 },
      },
      {
        label: 'Heavy limbs, puffiness, or cloudy morning fog',
        sub: 'Worse on damp humid days or after sweets/dairy',
        scores: { phlegm_dampness: 3, qi_deficiency: 1 },
      },
      {
        label: 'Dry skin, dry lips, or dry eyes by afternoon',
        sub: 'Tend to sip fluids frequently with dryness',
        scores: { yin_deficiency: 3 },
      },
    ],
  },
  {
    id: 'stress',
    dimension: 'Stress Resilience & Qi Flow',
    prompt: 'How do emotional or cognitive stressors register physically?',
    options: [
      {
        label: 'Adapt smoothly and recover quickly once resolved',
        sub: 'Breathing remains deep and unhurried',
        scores: { balanced: 3 },
      },
      {
        label: 'Neck/jaw tightness, hypochondriac tension, or PMS flares',
        sub: 'Mood and energy visibly improve after brisk movement',
        scores: { qi_stagnation: 3 },
      },
      {
        label: 'Overwhelmed into physical exhaustion or chilliness',
        sub: 'Stress rapidly depletes morning stamina',
        scores: { qi_deficiency: 2, yang_deficiency: 2 },
      },
    ],
  },
  {
    id: 'circulation',
    dimension: 'Microcirculation & Recovery',
    prompt: 'How do skin complexion, bruising, and recovery look?',
    options: [
      {
        label: 'Even natural glow and clean workout recovery',
        sub: 'Rarely experience localized fixed aches',
        scores: { balanced: 3 },
      },
      {
        label: 'Dark under-eye rings, slow bruise healing, or fixed stiffness',
        sub: 'Dull complexion or cold fingers/toes',
        scores: { blood_stasis: 3, yang_deficiency: 1 },
      },
      {
        label: 'Pale complexion with occasional orthostatic dizziness',
        sub: 'Fatigued after heavy cycles or blood loss',
        scores: { qi_deficiency: 3 },
      },
    ],
  },
  {
    id: 'immunity',
    dimension: 'Defensive Wei Qi & Seasonal Adaptation',
    prompt: 'How does your body react to seasonal transitions or drafts?',
    options: [
      {
        label: 'Rarely catch seasonal bugs; bounce back swiftly',
        sub: 'Robust mucosal and skin tolerance',
        scores: { balanced: 3 },
      },
      {
        label: 'Sensitive to cold wind, spontaneous daytime sweating',
        sub: 'Long recovery window after minor respiratory colds',
        scores: { qi_deficiency: 2, yang_deficiency: 2 },
      },
      {
        label: 'Congestion, sinus pressure, or sluggish lymphatic clearance',
        sub: 'Feels heavier during damp spring/autumn weather',
        scores: { phlegm_dampness: 3 },
      },
    ],
  },
  {
    id: 'tongue',
    dimension: 'Tongue Observation Helper',
    prompt: 'Examine your natural morning tongue in daylight before brushing:',
    options: [
      {
        label: 'Fresh rosy pink body with thin clean white coat',
        sub: 'Supple outline without teeth indentations or cracks',
        scores: { balanced: 3 },
        tongueSwatch: '#F48FB1',
      },
      {
        label: 'Pale, slightly puffy body with scalloped side teeth marks',
        sub: 'Indicates Spleen Qi & metabolic Yang sluggishness',
        scores: { qi_deficiency: 2, yang_deficiency: 2, phlegm_dampness: 1 },
        tongueSwatch: '#F8BBD0',
      },
      {
        label: 'Bright red tongue with minimal / scant coating',
        sub: 'Reflects depleted Yin fluids and mild internal heat',
        scores: { yin_deficiency: 3 },
        tongueSwatch: '#E11D48',
      },
      {
        label: 'Slightly purplish hue, dark sublingual veins, or greasy coat',
        sub: 'Signals Blood circulation stagnation or damp accumulation',
        scores: { blood_stasis: 2, qi_stagnation: 1, phlegm_dampness: 2 },
        tongueSwatch: '#9D174D',
      },
    ],
  },
];

interface ArchetypeProfile {
  key: PatternKey;
  title: string;
  tcmName: string;
  badgeColor: string;
  badgeBg: string;
  summary: string;
  modernCorrelate: string;
  tcmStrategy: string;
  favorFoods: string[];
  minimizeFoods: string[];
  acupoints: string;
  promptQuery: string;
}

const ARCHETYPES: Record<PatternKey, ArchetypeProfile> = {
  balanced: {
    key: 'balanced',
    title: 'Balanced Harmony (Ping He)',
    tcmName: 'Smooth Yin-Yang Equilibrium',
    badgeColor: '#059669',
    badgeBg: '#DCFCE7',
    summary:
      'Your Qi, Blood, thermal regulation, and nervous system recovery show resilient equilibrium.',
    modernCorrelate:
      'Aligns with stable glycemic variability, balanced autonomic HRV recovery, robust thyroid deiodination, and low systemic inflammatory tone (hs-CRP).',
    tcmStrategy:
      'Maintain seasonal rhythm alignment via the 24h Organ Clock, whole seasonal meals, and 30 minutes of moderate daily movement.',
    favorFoods: ['Colorful steamed vegetables', 'Wild fish & pasture protein', 'Sprouted grains & berries'],
    minimizeFoods: ['Ultra-processed sugars', 'Excess late-night eating'],
    acupoints: 'ST-36 (Zusanli) weekly preventive tonification',
    promptQuery: 'What preventive functional longevity labs and seasonal TCM habits help maintain a Balanced (Ping He) constitution?',
  },
  qi_deficiency: {
    key: 'qi_deficiency',
    title: 'Spleen Qi & Mitochondrial Deficit',
    tcmName: 'Qi Deficiency Pattern (Qi Xu)',
    badgeColor: '#D97706',
    badgeBg: '#FEF3C7',
    summary:
      'Fatigue intensifies after exertion or meals, signaling reduced digestive energy conversion and cellular stamina.',
    modernCorrelate:
      'Strongly parallels depleted intracellular iron stores (Ferritin < 50 ng/mL), subclinical B12/CoQ10 shortfall, mild hypochlorhydria, or low basal mitochondrial ATP turnover.',
    tcmStrategy:
      'Tonify Middle Burner Spleen Qi through slow eating, warm cooked foods, and gentle resistance + breathwork without over-exhausting workouts.',
    favorFoods: ['Warm slow-cooked oats & congee', 'Bone broth, chicken soup, sweet potato', 'Fresh ginger & astragalus root'],
    minimizeFoods: ['Ice-water & raw salads upon waking', 'Heavy deep-fried or excess refined sugar'],
    acupoints: 'ST-36 (Zusanli) & CV-6 (Qihai — Sea of Qi)',
    promptQuery: 'My TCM Constitution points to Spleen Qi Deficiency with fatigue. How do ferritin, B-vitamins, and warm foods rebuild energy?',
  },
  yang_deficiency: {
    key: 'yang_deficiency',
    title: 'Kidney Yang & Thyroid Warming Deficit',
    tcmName: 'Yang Deficiency Pattern (Yang Xu)',
    badgeColor: '#0369A1',
    badgeBg: '#E0F2FE',
    summary:
      'Persistent cold extremities, morning sluggishness, and seeking warmth reflect low metabolic heat output.',
    modernCorrelate:
      'Often mirrors upper-range TSH (> 2.5 mIU/L), suboptimal Free T3 cellular signaling, morning cortisol sluggishness, or low iron-dependent thermogenesis.',
    tcmStrategy:
      'Protect core lower-back warmth, take dawn sunlight walks, and kindle Yang cleanly with culinary warming spices rather than harsh stimulants.',
    favorFoods: ['Warm lamb/beef stew with ginger & cinnamon', 'Walnuts, black sesame & roasted root veggies', 'Cardamom & fennel herbal tea'],
    minimizeFoods: ['Cold iced smoothies & chilled yogurt', 'Raw uncooked crucifers in cold mornings'],
    acupoints: 'KD-3 (Taixi) & GV-4 (Mingmen — Gate of Vitality)',
    promptQuery: 'How does Kidney Yang deficiency relate to TSH/Free T3 thyroid thermogenesis and cold hands and feet?',
  },
  yin_deficiency: {
    key: 'yin_deficiency',
    title: 'Yin Fluid & Autonomic Settling Deficit',
    tcmName: 'Yin Deficiency Pattern (Yin Xu)',
    badgeColor: '#E11D48',
    badgeBg: '#FFE4E6',
    summary:
      'Evening restlessness, dryness, and subtle afternoon warmth point to depleted cooling restoration reserves.',
    modernCorrelate:
      'Frequently connects to nocturnal sympathetic tone activation, flattened diurnal cortisol downslope, cellular dehydration, or perimenopausal autonomic shifts.',
    tcmStrategy:
      'Nourish moist cellular repair before 11 PM, dim harsh evening lighting, and integrate calming slow nasal breathwork.',
    favorFoods: ['Steamed pears, white fungus, asparagus & avocado', 'Omega-3 flax, wild salmon & sesame seeds', 'Chrysanthemum & goji berry tea'],
    minimizeFoods: ['Late-afternoon espresso & drying spices (chili)', 'Late-night bright screens'],
    acupoints: 'KD-6 (Zhaohai) & SP-6 (Sanyinjiao)',
    promptQuery: 'My assessment highlights Yin Deficiency with evening restlessness and dryness. How do magnesium, electrolytes, and sleep hygiene support Yin?',
  },
  phlegm_dampness: {
    key: 'phlegm_dampness',
    title: 'Spleen Dampness & Metabolic Sluggishness',
    tcmName: 'Phlegm-Dampness Pattern (Tan Shi)',
    badgeColor: '#0F766E',
    badgeBg: '#CCFBF1',
    summary:
      'Heaviness, post-meal brain fog, puffiness, and sluggish lymphatic flow reflect damp accumulation obstructing clarity.',
    modernCorrelate:
      'Correlates closely with early insulin resistance (elevated triglycerides/fasting insulin), intestinal dysbiosis/SIBO fermentation, or sluggish bile flow.',
    tcmStrategy:
      'Dry Internal Dampness via brisk post-meal walking, aromatic digestive bitters, and clean fasting intervals between meals.',
    favorFoods: ['Arugula, artichoke, celery & radish', 'Dried tangerine peel (Chen Pi) & ginger tea', 'Soaked adzuki beans & buckwheat'],
    minimizeFoods: ['Heavy dairy, refined pastries & cold sweets', 'Constant grazing between meals'],
    acupoints: 'SP-9 (Yinlingquan) & ST-40 (Fenglong)',
    promptQuery: 'How do Spleen Dampness and post-meal brain fog connect to insulin sensitivity, bile flow, and SIBO?',
  },
  qi_stagnation: {
    key: 'qi_stagnation',
    title: 'Liver Qi Stagnation & Vagal Tension',
    tcmName: 'Qi Stagnation Pattern (Qi Yu)',
    badgeColor: '#7C3AED',
    badgeBg: '#EDE9FE',
    summary:
      'Stress reactivity, neck tightness, sighing, and 1–3 AM awakenings reflect constrained smooth energetic circulation.',
    modernCorrelate:
      'Matches lowered heart rate variability (HRV), elevated catecholamine/cortisol reactivity, diaphragm tightness, and visceral motility sensitivity (IBS pattern).',
    tcmStrategy:
      'Course the Liver meridian daily with rhythmic outdoor walking, torso unwinding stretches, and sour-aromatic herbs.',
    favorFoods: ['Crisp greens, broccoli sprouts & lemon water', 'Rosebud, mint, or chamomile infusion', 'Moderate fermented kimchi/sauerkraut'],
    minimizeFoods: ['Excess alcohol at night & high-dose caffeine', 'Suppressing breaks during high-focus blocks'],
    acupoints: 'LR-3 (Taichong) & PC-6 (Neiguan)',
    promptQuery: 'How do Liver Qi stagnation and vagal tone explain stress headaches, 3am waking, and neck tension?',
  },
  blood_stasis: {
    key: 'blood_stasis',
    title: 'Microcirculatory & Blood Flow Sluggishness',
    tcmName: 'Blood Stasis Pattern (Xue Yu)',
    badgeColor: '#9D174D',
    badgeBg: '#FCE7F3',
    summary:
      'Fixed stiffness, cool fingers, and slower tissue recovery point to suboptimal endothelial & microvascular flow.',
    modernCorrelate:
      'Links to endothelial nitric oxide reactivity, elevated hs-CRP or ferritin imbalance, and sedentary microcirculatory pooling.',
    tcmStrategy:
      'Warm vessels gently with daily Zone-2 movement, polyphenol-rich deeply pigmented plants, and diaphragmatic breathing.',
    favorFoods: ['Beets, pomegranate, turmeric with black pepper', 'Hawthorn berry tea & dark leafy greens', 'Extra virgin olive oil & wild omega-3'],
    minimizeFoods: ['Trans-fats, excess sitting > 90 min without movement', 'Ice-cold shocks to limbs'],
    acupoints: 'SP-10 (Xuehai — Sea of Blood) & LI-4 (Hegu)',
    promptQuery: 'How can functional vascular labs (hs-CRP, omega index, ferritin) and TCM Blood-invigorating habits improve microcirculation?',
  },
};

export default function ConstitutionScreen() {
  const router = useRouter();
  const { profile, fetchProfile, saveProfile } = useProfileStore();
  const { isAuthenticated, canAccessChat, fullName } = useAuthStore();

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
    primary: ArchetypeProfile;
    axes: Array<{ label: string; key: PatternKey; pct: number; color: string }>;
    pendingLifestyle?: Record<string, any>;
  } | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
    }
  }, [isAuthenticated]);

  // If user already has saved constitution and hasn't started answering, offer view
  const savedConstitutionTitle = profile?.lifestyle?.tcm_constitution;
  const savedAxes = profile?.lifestyle?.constitution_scores;

  useEffect(() => {
    if (
      savedConstitutionTitle &&
      Array.isArray(savedAxes) &&
      savedAxes.length > 0 &&
      Object.keys(answers).length === 0 &&
      !showResults &&
      !computedResult
    ) {
      const matched =
        Object.values(ARCHETYPES).find((a) => a.title === savedConstitutionTitle) ||
        ARCHETYPES.qi_deficiency;
      setComputedResult({ primary: matched, axes: savedAxes });
      setShowResults(true);
    }
  }, [savedConstitutionTitle]);

  const currentQuestion = QUESTIONS[stepIndex];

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

    QUESTIONS.forEach((q) => {
      const optIdx = finalAnswers[q.id];
      if (optIdx !== undefined && q.options[optIdx]) {
        const sc = q.options[optIdx].scores;
        (Object.keys(sc) as PatternKey[]).forEach((k) => {
          raw[k] = (raw[k] || 0) + (sc[k] || 0);
        });
      }
    });

    // Determine dominant pattern (if balanced >= 15 and no imbalance >= 8, balanced wins)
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
      { label: 'Vital Qi Deficit', key: 'qi_deficiency' as PatternKey, pct: scalePct(raw.qi_deficiency, 12), color: '#D97706' },
      { label: 'Yang Warmth Deficit', key: 'yang_deficiency' as PatternKey, pct: scalePct(raw.yang_deficiency, 10), color: '#0369A1' },
      { label: 'Liver Qi Tension', key: 'qi_stagnation' as PatternKey, pct: scalePct(raw.qi_stagnation, 11), color: '#7C3AED' },
      { label: 'Spleen Dampness', key: 'phlegm_dampness' as PatternKey, pct: scalePct(raw.phlegm_dampness, 11), color: '#0F766E' },
      { label: 'Yin Fluid Deficit', key: 'yin_deficiency' as PatternKey, pct: scalePct(raw.yin_deficiency, 12), color: '#E11D48' },
      { label: 'Harmony (Ping He)', key: 'balanced' as PatternKey, pct: scalePct(raw.balanced, 27), color: '#059669' },
    ];

    const primary = ARCHETYPES[primaryKey];
    const mergedLifestyle = {
      ...(profile?.lifestyle || {}),
      tcm_constitution: primary.title,
      constitution_scores: axes,
      constitution_updated_at: getLocalDateISO(),
    };

    setComputedResult({ primary, axes, pendingLifestyle: mergedLifestyle });
    setShowResults(true);
    setSaveError(null);
    setNeedsBaselineSetup(false);

    if (!isAuthenticated) {
      setSaveError('Sign in to synchronize your constitution score with your personal health profile.');
      return;
    }

    // Persist into HealthProfile lifestyle JSONB so AI Chat, Home, and Profile adapt dynamically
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
        setSaveError(err?.message || 'Unable to sync constitution to your Health Profile.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBaselineAndSync = async () => {
    if (!computedResult?.pendingLifestyle) return;
    const cleanDob = setupDob.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      setSaveError('Please enter your Date of Birth in YYYY-MM-DD format.');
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
      setSaveError(storeErr || 'Unable to save baseline profile right now.');
    }
  };

  const handleSelectOption = async (optIndex: number) => {
    const nextAnswers = { ...answers, [currentQuestion.id]: optIndex };
    setAnswers(nextAnswers);

    if (stepIndex < QUESTIONS.length - 1) {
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
    const { primary, axes } = computedResult;
    return (
      <SafeAreaView style={styles.safeContainer}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.75}>
              <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.retakeBtn} onPress={handleRetake} activeOpacity={0.8}>
              <AuraIcon name="refresh-cw" size={13} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.retakeBtnText}>Retake Assessment</Text>
            </TouchableOpacity>
          </View>

          {/* Hero Archetype Card */}
          <View style={styles.resultHeroCard}>
            <View style={styles.resultHeaderBadges}>
              <View style={[styles.archetypePill, { backgroundColor: primary.badgeBg }]}>
                <AuraIcon name="compass" size={13} color={primary.badgeColor} strokeWidth={2.2} />
                <Text style={[styles.archetypePillText, { color: primary.badgeColor }]}>
                  PRIMARY PATTERN • {primary.tcmName.toUpperCase()}
                </Text>
              </View>
              {saving ? (
                <ActivityIndicator size="small" color="#0D9488" />
              ) : savedSuccess ? (
                <View style={styles.savedChip}>
                  <AuraIcon name="check-circle" size={12} color="#15803D" strokeWidth={2.2} />
                  <Text style={styles.savedChipText}>Synced to AI Profile</Text>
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
                  Initialize Biometric Baseline to Save Assessment
                </Text>
                <Text style={{ fontSize: 12, color: '#334155', lineHeight: 17 }}>
                  Add your Date of Birth and Biological Sex so AuraHealth can persist this constitution into your AI consultation profile.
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
                    placeholder="DOB (YYYY-MM-DD)"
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
                          {sx === 'female' ? 'F' : sx === 'male' ? 'M' : 'Other'}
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
                    {saving ? 'Saving...' : 'Save & Sync Constitution to Profile'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Multi-Axis Constitutional Spectrum */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <AuraIcon name="bar-chart" size={17} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.cardTitle}>6-Axis Constitutional Distribution</Text>
            </View>
            <Text style={styles.cardSub}>
              Integrates Wang Qi constitutional tendencies with autonomic & metabolic balance
            </Text>

            <View style={styles.axesList}>
              {axes.map((ax) => (
                <View key={ax.key} style={styles.axisRow}>
                  <View style={styles.axisLabelRow}>
                    <Text style={styles.axisLabel}>{ax.label}</Text>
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
              <Text style={styles.modernLabel}>MODERN FUNCTIONAL MEDICINE CORRELATES</Text>
            </View>
            <Text style={styles.boxBody}>{primary.modernCorrelate}</Text>
          </View>

          <View style={styles.tcmCard}>
            <View style={styles.boxHeader}>
              <AuraIcon name="compass" size={15} color="#B45309" strokeWidth={2.2} />
              <Text style={styles.tcmLabel}>TRADITIONAL TCM RESTORATION STRATEGY</Text>
            </View>
            <Text style={styles.boxBody}>{primary.tcmStrategy}</Text>
          </View>

          {/* Thermal Nutrition Plan */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <AuraIcon name="leaf" size={17} color="#059669" strokeWidth={2.2} />
              <Text style={styles.cardTitle}>Food Energetics & Acupoint Guidance</Text>
            </View>

            <View style={styles.foodGrid}>
              <View style={styles.foodColFavor}>
                <Text style={[styles.foodColTitle, { color: '#065F46' }]}>FAVOR DAILY</Text>
                {primary.favorFoods.map((f, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <AuraIcon name="check" size={12} color="#059669" strokeWidth={2.5} />
                    <Text style={styles.foodText}>{f}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.foodColAvoid}>
                <Text style={[styles.foodColTitle, { color: '#991B1B' }]}>MINIMIZE</Text>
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
              <Text style={styles.acupointText}>Key Acupressure Points: {primary.acupoints}</Text>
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
            <Text style={styles.consultBtnText}>Consult Aura About My Constitution</Text>
            <AuraIcon name="arrow-right" size={15} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Interactive Assessment Stepper UI
  const progressPct = Math.round(((stepIndex + 1) / QUESTIONS.length) * 100);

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
              {stepIndex > 0 ? 'Previous Question' : 'Back'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.stepCounter}>
            {stepIndex + 1} of {QUESTIONS.length}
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
            Your constitutional profile synchronizes with AI Consultations to personalize TCM energetics alongside lab markers.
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
