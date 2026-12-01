import React, { useState, useCallback } from 'react';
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
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../src/services/apiClient';
import { useAuthStore } from '../../src/store/authStore';
import { getLocalDateISO } from '../../src/utils/date';
import AuraIcon, { IconName } from '../../src/components/AuraIcon';

interface CheckInItem {
  id: string;
  checkin_date: string;
  energy_score: number;
  sleep_score: number;
  digestion_score: number;
  stress_score: number;
  symptoms: string[];
  notes?: string;
  tcm_insight?: string;
}

const SYMPTOM_TAGS = [
  { key: 'toolsExtra.tagFatigue', value: 'Morning fatigue' },
  { key: 'toolsExtra.tagCold', value: 'Cold hands / feet' },
  { key: 'toolsExtra.tagWaking', value: '3am waking' },
  { key: 'toolsExtra.tagBloating', value: 'Post-meal bloating' },
  { key: 'toolsExtra.tagBrainFog', value: 'Brain fog' },
  { key: 'toolsExtra.tagDry', value: 'Dry skin / eyes' },
  { key: 'toolsExtra.tagNeck', value: 'Neck tension' },
  { key: 'toolsExtra.tagVitality', value: 'Strong vitality' },
];

const SCORE_LEVELS = [
  { val: 1, key: 'toolsExtra.scale1', color: '#DC2626', bg: '#FEE2E2' },
  { val: 2, key: 'toolsExtra.scale2', color: '#D97706', bg: '#FEF3C7' },
  { val: 3, key: 'toolsExtra.scale3', color: '#0284C7', bg: '#E0F2FE' },
  { val: 4, key: 'toolsExtra.scale4', color: '#0D9488', bg: '#CCFBF1' },
  { val: 5, key: 'toolsExtra.scale5', color: '#059669', bg: '#DCFCE7' },
];

export default function DailyCheckInScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const [energy, setEnergy] = useState(3);
  const [sleep, setSleep] = useState(3);
  const [digestion, setDigestion] = useState(3);
  const [stress, setStress] = useState(3);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const [logs, setLogs] = useState<CheckInItem[]>([]);
  const [streakDays, setStreakDays] = useState(0);
  const [avgEnergy, setAvgEnergy] = useState(0);
  const [avgSleep, setAvgSleep] = useState(0);
  const [latestInsight, setLatestInsight] = useState<string>(
    () => t('toolsExtra.defaultInsight')
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadCheckins = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      setErrorMsg(t('toolsExtra.signInCheckinErr'));
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiClient.getCheckins();
      if (data) {
        const rows: CheckInItem[] = Array.isArray(data.logs) ? data.logs : [];
        setLogs(rows);
        setStreakDays(data.streak_days || 0);
        setAvgEnergy(data.avg_energy || 0);
        setAvgSleep(data.avg_sleep || 0);
        if (data.latest_insight) {
          setLatestInsight(data.latest_insight);
        }
        // Pre-populate if today's log already exists (using local date!)
        const todayStr = getLocalDateISO();
        const todayLog = rows.find((r) => r.checkin_date === todayStr);
        if (todayLog) {
          setEnergy(todayLog.energy_score);
          setSleep(todayLog.sleep_score);
          setDigestion(todayLog.digestion_score);
          setStress(todayLog.stress_score);
          setSelectedSymptoms(todayLog.symptoms || []);
          setNotes(todayLog.notes || '');
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to fetch daily check-ins from server.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadCheckins();
    }, [loadCheckins])
  );

  const toggleSymptom = (tag: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSaveCheckin = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    setSaving(true);
    setSavedToast(false);
    setErrorMsg(null);
    try {
      const saved = await apiClient.saveCheckin({
        checkin_date: getLocalDateISO(),
        energy_score: energy,
        sleep_score: sleep,
        digestion_score: digestion,
        stress_score: stress,
        symptoms: selectedSymptoms,
        notes: notes.trim() || undefined,
      });
      if (saved?.tcm_insight) {
        setLatestInsight(saved.tcm_insight);
      }
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3500);
      await loadCheckins();
    } catch (err: any) {
      setSavedToast(false);
      setErrorMsg(err?.message || 'Unable to save check-in to server. Please check connection.');
    } finally {
      setSaving(false);
    }
  };

  const renderDomainRow = (
    title: string,
    icon: IconName,
    iconColor: string,
    value: number,
    onChange: (v: number) => void
  ) => (
    <View style={styles.domainBlock}>
      <View style={styles.domainHeader}>
        <View style={styles.domainTitleRow}>
          <AuraIcon name={icon} size={15} color={iconColor} strokeWidth={2.2} />
          <Text style={styles.domainTitle}>{title}</Text>
        </View>
        <Text style={styles.domainValueText}>{value} / 5</Text>
      </View>

      <View style={styles.pillScaleRow}>
        {SCORE_LEVELS.map((lvl) => {
          const active = value === lvl.val;
          return (
            <TouchableOpacity
              key={lvl.val}
              style={[
                styles.scalePill,
                active && { backgroundColor: lvl.bg, borderColor: lvl.color },
              ]}
              onPress={() => onChange(lvl.val)}
              activeOpacity={0.8}
            >
              <Text style={[styles.scaleNum, active && { color: lvl.color }]}>
                {lvl.val}
              </Text>
              <Text style={[styles.scaleLbl, active && { color: lvl.color }]}>
                {t(lvl.key)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  // Build 7-day SVG chart points chronologically (oldest -> newest)
  const chartData = [...logs].slice(0, 7).reverse();
  const chartW = 540;
  const chartH = 140;
  const padX = 28;
  const padY = 18;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const buildLinePoints = (extractor: (item: CheckInItem) => number) => {
    if (chartData.length === 0) return '';
    return chartData
      .map((item, idx) => {
        const x =
          chartData.length === 1
            ? chartW / 2
            : padX + (idx / (chartData.length - 1)) * innerW;
        const val = extractor(item);
        const y = padY + ((5 - val) / 4) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Navigation */}
        <View style={styles.topRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.75}>
            <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.backBtnText}>{t('common.back')}</Text>
          </TouchableOpacity>

          <View style={styles.streakPill}>
            <AuraIcon name="flame" size={13} color="#D97706" strokeWidth={2.2} />
            <Text style={styles.streakPillText}>{streakDays}{t('toolsExtra.streakBannerSuffix')}</Text>
          </View>
        </View>

        <Text style={styles.pageTitle}>{t('toolsExtra.checkinTitle')}</Text>
        <Text style={styles.pageSub}>{t('toolsExtra.checkinSub')}</Text>

        {errorMsg && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FECACA',
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <AuraIcon name="alert-triangle" size={15} color="#DC2626" strokeWidth={2} />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: '#B91C1C' }}>
              {errorMsg}
            </Text>
          </View>
        )}

        {/* Top Summary KPI Strip */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiVal}>{streakDays}{t('toolsExtra.streakUnit')}</Text>
            <Text style={styles.kpiLbl}>{t('toolsExtra.streakLabel')}</Text>
          </View>
          <View style={styles.kpiDivider} />
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: '#D97706' }]}>
              {avgEnergy > 0 ? `${avgEnergy}/5` : '--'}
            </Text>
            <Text style={styles.kpiLbl}>{t('toolsExtra.energyAvg')}</Text>
          </View>
          <View style={styles.kpiDivider} />
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: '#7C3AED' }]}>
              {avgSleep > 0 ? `${avgSleep}/5` : '--'}
            </Text>
            <Text style={styles.kpiLbl}>{t('toolsExtra.sleepAvg')}</Text>
          </View>
        </View>

        {/* Live Integrative Insight Card */}
        <View style={styles.insightCard}>
          <View style={styles.insightHeader}>
            <AuraIcon name="sparkles" size={15} color="#0F766E" strokeWidth={2.2} />
            <Text style={styles.insightHeaderText}>{t('toolsExtra.liveInsight')}</Text>
          </View>
          <Text style={styles.insightBody}>{latestInsight}</Text>
        </View>

        {/* Daily Metrics Form */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('toolsExtra.logTodayTitle')}</Text>

          {renderDomainRow(t('toolsExtra.dimEnergy'), 'zap', '#D97706', energy, setEnergy)}
          {renderDomainRow(t('toolsExtra.dimSleep'), 'moon', '#7C3AED', sleep, setSleep)}
          {renderDomainRow(t('toolsExtra.dimDigestion'), 'compass', '#059669', digestion, setDigestion)}
          {renderDomainRow(t('toolsExtra.dimStress'), 'wind', '#0284C7', stress, setStress)}

          <Text style={styles.subLabel}>{t('toolsExtra.signalsTitle')}</Text>
          <View style={styles.symptomsWrap}>
            {SYMPTOM_TAGS.map((tag) => {
              const active = selectedSymptoms.includes(tag.value);
              return (
                <TouchableOpacity
                  key={tag.value}
                  style={[styles.symptomTag, active && styles.symptomTagActive]}
                  onPress={() => toggleSymptom(tag.value)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.symptomTagText, active && styles.symptomTagTextActive]}>
                    {t(tag.key)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.subLabel}>{t('toolsExtra.notesLabel')}</Text>
          <TextInput
            style={styles.notesInput}
            placeholder={t('toolsExtra.notesPlaceholder')}
            placeholderTextColor="#94A3B8"
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <TouchableOpacity
            style={[styles.saveBtn, savedToast && styles.saveBtnSuccess]}
            onPress={handleSaveCheckin}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <AuraIcon
                  name={savedToast ? 'check' : 'sparkles'}
                  size={16}
                  color="#FFFFFF"
                  strokeWidth={2.4}
                />
                <Text style={styles.saveBtnText}>
                  {savedToast ? t('toolsExtra.checkinSavedBtn') : t('toolsExtra.saveCheckin')}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* 7-Day Multi-Metric Trend Chart */}
        {chartData.length > 0 && (
          <View style={styles.card}>
            <View style={styles.chartTitleRow}>
              <View style={styles.domainTitleRow}>
                <AuraIcon name="trending-up" size={16} color="#0D9488" strokeWidth={2.2} />
                <Text style={styles.cardTitle}>{t('toolsExtra.trendTitle')}</Text>
              </View>
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#D97706' }]} />
                  <Text style={styles.legendText}>{t('toolsExtra.legendEnergy')}</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#7C3AED' }]} />
                  <Text style={styles.legendText}>{t('toolsExtra.legendSleep')}</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#059669' }]} />
                  <Text style={styles.legendText}>{t('toolsExtra.legendDigestion')}</Text>
                </View>
              </View>
            </View>

            {Platform.OS === 'web' && (
              <View style={styles.svgChartBox}>
                <svg width="100%" height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
                  {[1, 2, 3, 4, 5].map((tick) => {
                    const y = padY + ((5 - tick) / 4) * innerH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={chartW - padX}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <text x={8} y={y + 4} fontSize="10" fill="#94A3B8" fontWeight="600">
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {chartData.length > 1 && (
                    <>
                      <polyline
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="2.5"
                        points={buildLinePoints((d) => d.energy_score)}
                      />
                      <polyline
                        fill="none"
                        stroke="#7C3AED"
                        strokeWidth="2.5"
                        points={buildLinePoints((d) => d.sleep_score)}
                      />
                      <polyline
                        fill="none"
                        stroke="#059669"
                        strokeWidth="2.5"
                        points={buildLinePoints((d) => d.digestion_score)}
                      />
                    </>
                  )}

                  {chartData.map((item, idx) => {
                    const x =
                      chartData.length === 1
                        ? chartW / 2
                        : padX + (idx / (chartData.length - 1)) * innerW;
                    const yE = padY + ((5 - item.energy_score) / 4) * innerH;
                    const yS = padY + ((5 - item.sleep_score) / 4) * innerH;
                    const shortDate = item.checkin_date.slice(5);
                    return (
                      <g key={item.id}>
                        <circle cx={x} cy={yE} r="4" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
                        <circle cx={x} cy={yS} r="4" fill="#7C3AED" stroke="#FFFFFF" strokeWidth="1.5" />
                        <text
                          x={x}
                          y={chartH - 2}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#64748B"
                          fontWeight="600"
                        >
                          {shortDate}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </View>
            )}

            {/* Recent Logs History */}
            <View style={{ marginTop: 14, gap: 8 }}>
              {logs.slice(0, 5).map((item) => (
                <View key={item.id} style={styles.historyRow}>
                  <View style={styles.historyDateCol}>
                    <Text style={styles.historyDate}>{item.checkin_date}</Text>
                    <Text style={styles.historyScores}>
                      E:{item.energy_score} • S:{item.sleep_score} • D:{item.digestion_score} • C:{item.stress_score}
                    </Text>
                  </View>
                  <View style={styles.historySymCol}>
                    <Text style={styles.historySymText} numberOfLines={1}>
                      {item.symptoms?.length ? item.symptoms.join(', ') : 'Balanced day'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {loading && logs.length === 0 && (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#0D9488" />
          </View>
        )}

        <View style={{ height: 40 }} />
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
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  streakPillText: { fontSize: 12, fontWeight: '800', color: '#B45309' },
  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  pageSub: { fontSize: 13, color: '#64748B', lineHeight: 19, marginBottom: 16 },
  kpiRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    alignItems: 'center',
  },
  kpiBox: { flex: 1, alignItems: 'center' },
  kpiVal: { fontSize: 20, fontWeight: '800', color: '#0D9488' },
  kpiLbl: { fontSize: 11, fontWeight: '600', color: '#64748B', marginTop: 2 },
  kpiDivider: { width: 1, height: 28, backgroundColor: '#E2E8F0' },
  insightCard: {
    backgroundColor: '#F0FDFA',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#99F6E4',
    marginBottom: 16,
  },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  insightHeaderText: { fontSize: 11, fontWeight: '800', color: '#0F766E', letterSpacing: 0.4 },
  insightBody: { fontSize: 13, color: '#334155', lineHeight: 20 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  cardTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 14 },
  domainBlock: { marginBottom: 16 },
  domainHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  domainTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  domainTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  domainValueText: { fontSize: 13, fontWeight: '800', color: '#0D9488' },
  pillScaleRow: { flexDirection: 'row', gap: 6 },
  scalePill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  scaleNum: { fontSize: 14, fontWeight: '800', color: '#334155' },
  scaleLbl: { fontSize: 10, fontWeight: '600', color: '#64748B', marginTop: 1 },
  subLabel: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 6, marginBottom: 8 },
  symptomsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  symptomTag: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  symptomTagActive: { backgroundColor: '#F0FDFA', borderColor: '#0D9488' },
  symptomTagText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  symptomTagTextActive: { color: '#0F766E', fontWeight: '700' },
  notesInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    minHeight: 68,
    fontSize: 13,
    color: '#0F172A',
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 14,
  },
  saveBtnSuccess: { backgroundColor: '#059669' },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  chartTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  legendRow: { flexDirection: 'row', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  svgChartBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  historyDateCol: {},
  historyDate: { fontSize: 12, fontWeight: '800', color: '#0F172A' },
  historyScores: { fontSize: 11, fontWeight: '600', color: '#0D9488', marginTop: 2 },
  historySymCol: { flex: 1, alignItems: 'flex-end' },
  historySymText: { fontSize: 12, color: '#64748B' },
});
