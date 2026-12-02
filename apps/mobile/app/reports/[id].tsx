import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  SafeAreaView,
  Platform,
  Share,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../src/services/apiClient';
import { useScreenPrivacy } from '../../src/hooks/useScreenPrivacy';
import AuraIcon from '../../src/components/AuraIcon';

interface BiomarkerItem {
  id: string;
  marker_code: string;
  marker_name: string;
  value: number;
  unit: string;
  ref_low?: number;
  ref_high?: number;
  functional_low?: number;
  functional_high?: number;
  status: 'low' | 'normal' | 'high' | 'unknown';
  user_corrected: boolean;
}

interface ReportDetail {
  id: string;
  file_path?: string;
  report_date: string;
  results: BiomarkerItem[];
  raw_extraction: {
    panel_name?: string;
    lab_name?: string;
    summary_plain_language?: string;
    modern_perspective?: string;
    traditional_tcm_perspective?: string;
    suggested_follow_up?: string[];
    questions_for_doctor?: string[];
  };
}

function renderInlineRichText(text?: string) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text key={index} style={{ fontWeight: '800', color: '#0F172A' }}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <Text key={index} style={{ fontStyle: 'italic' }}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return part;
  });
}

interface TrendMarkerSeries {
  marker_code: string;
  marker_name: string;
  unit: string;
  functional_low?: number;
  functional_high?: number;
  points: Array<{ date: string; value: number; status: string }>;
}

export default function ReportDetailScreen() {
  const { t } = useTranslation();
  useScreenPrivacy();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [rangeMode, setRangeMode] = useState<'functional' | 'conventional'>('functional');

  // Edit modal state
  const [editingMarker, setEditingMarker] = useState<BiomarkerItem | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editRefLow, setEditRefLow] = useState('');
  const [editRefHigh, setEditRefHigh] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Doctor sheet modal
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [copiedBanner, setCopiedBanner] = useState(false);

  // Trends sparkline modal
  const [showTrendsModal, setShowTrendsModal] = useState(false);
  const [trendSeries, setTrendSeries] = useState<TrendMarkerSeries[]>([]);
  const [selectedTrendCode, setSelectedTrendCode] = useState<string>('');
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [trendsError, setTrendsError] = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, [id]);

  const loadReport = async () => {
    if (!id) {
      setReport(null);
      setLoadError('Invalid lab report identifier.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiClient.getReportDetail(id);
      setReport(data);
    } catch (err: any) {
      setReport(null);
      setLoadError(err?.message || 'Lab report not found or unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const openTrendsModal = async (preferredCode?: string) => {
    setShowTrendsModal(true);
    setLoadingTrends(true);
    setTrendsError(null);
    try {
      const res = await apiClient.getReportTrends();
      const markers: TrendMarkerSeries[] = res?.markers || [];
      setTrendSeries(markers);
      if (preferredCode && markers.some((m) => m.marker_code === preferredCode)) {
        setSelectedTrendCode(preferredCode);
      } else if (markers.length > 0) {
        setSelectedTrendCode(markers[0].marker_code);
      }
    } catch (err: any) {
      setTrendSeries([]);
      setTrendsError(err?.message || t('reportModal.trendsErr'));
    } finally {
      setLoadingTrends(false);
    }
  };

  const getActiveBounds = (m: BiomarkerItem) => {
    if (rangeMode === 'functional' && m.functional_low !== undefined && m.functional_high !== undefined) {
      return { low: m.functional_low, high: m.functional_high, isFunctional: true };
    }
    return { low: m.ref_low, high: m.ref_high, isFunctional: false };
  };

  const getDisplayStatus = (m: BiomarkerItem): { key: 'low' | 'normal' | 'high'; label: string } => {
    const { low, high, isFunctional } = getActiveBounds(m);
    if (low !== undefined && m.value < low) {
      return { key: 'low', label: isFunctional ? t('reportExtra.statusLowTarget') : t('reportExtra.statusLow') };
    }
    if (high !== undefined && m.value > high) {
      return { key: 'high', label: isFunctional ? t('reportExtra.statusHighTarget') : t('reportExtra.statusHigh') };
    }
    return { key: 'normal', label: isFunctional ? t('reportExtra.statusOptimal') : t('reportExtra.statusNormal') };
  };

  const handleOpenEdit = (marker: BiomarkerItem) => {
    setEditError(null);
    setEditingMarker(marker);
    setEditValue(String(marker.value));
    setEditUnit(marker.unit);
    setEditRefLow(marker.ref_low !== undefined ? String(marker.ref_low) : '');
    setEditRefHigh(marker.ref_high !== undefined ? String(marker.ref_high) : '');
  };

  const handleSaveCorrection = async () => {
    if (!editingMarker) return;
    const numVal = parseFloat(editValue);
    if (isNaN(numVal)) {
      setEditError(t('reportModal.invalidNumberErr'));
      return;
    }
    const lowNum = editRefLow.trim() ? parseFloat(editRefLow) : editingMarker.ref_low;
    const highNum = editRefHigh.trim() ? parseFloat(editRefHigh) : editingMarker.ref_high;
    if (
      (editRefLow.trim() && isNaN(Number(lowNum))) ||
      (editRefHigh.trim() && isNaN(Number(highNum)))
    ) {
      setEditError(t('reportModal.invalidBoundsErr'));
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      await apiClient.request<BiomarkerItem>(
        `/v1/reports/${id}/results/${editingMarker.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            value: numVal,
            unit: editUnit,
            ref_low: lowNum,
            ref_high: highNum,
          }),
        }
      );

      setEditingMarker(null);
      await loadReport();
    } catch (err: any) {
      setEditError(err?.message || t('reportModal.saveEditErr'));
    } finally {
      setSavingEdit(false);
    }
  };

  const calculateGaugePercent = (val: number, low?: number, high?: number): `${number}%` => {
    if (low === undefined || high === undefined) return '50%';
    if (val < low) {
      const ratio = low > 0 ? Math.max(0, val / low) : 0;
      return `${Math.round(ratio * 25)}%`;
    }
    if (val > high) {
      const excess = (val - high) / (high * 0.5 || 1);
      return `${Math.min(96, Math.round(75 + excess * 25))}%`;
    }
    const midRatio = (val - low) / (high - low || 1);
    return `${Math.round(25 + midRatio * 50)}%`;
  };

  const handleConsultReport = () => {
    if (!report) return;
    const flagged = report.results
      .filter((r) => getDisplayStatus(r).key !== 'normal')
      .map((r) => `${r.marker_name} (${r.value} ${r.unit})`)
      .join(', ');
    const prompt = flagged
      ? `Analyze my lab report (${report.report_date}) focusing on these out-of-optimal biomarkers: ${flagged}.`
      : `Review my ${report.report_date} lab panel biomarkers from a Functional Medicine and TCM perspective.`;

    router.push({
      pathname: '/chat/new',
      params: {
        initialPrompt: prompt,
        attachReportId: report.id,
        attachReportTitle:
          report.raw_extraction?.panel_name ||
          report.raw_extraction?.lab_name ||
          (report.file_path?.startsWith('manual://')
            ? report.file_path.replace('manual://', '')
            : null) ||
          `Lab Panel (${report.report_date})`,
      },
    });
  };

  const buildSummaryText = () => {
    if (!report) return '';
    return `AURAHEALTH LABORATORY REPORT SUMMARY\nDate: ${report.report_date}\nView Mode: ${
      rangeMode === 'functional' ? 'Functional Optimal' : 'Conventional Lab'
    }\n\nBIOMARKERS:\n${report.results
      .map((m) => {
        const b = getActiveBounds(m);
        const st = getDisplayStatus(m);
        return `• ${m.marker_name}: ${m.value} ${m.unit} (Target: ${b.low ?? '-'}–${b.high ?? '-'}) [${st.label}]`;
      })
      .join('\n')}\n\nCLINICAL SUMMARY:\n${
      report.raw_extraction.summary_plain_language || ''
    }\n\nQUESTIONS FOR YOUR DOCTOR:\n${(report.raw_extraction.questions_for_doctor || [])
      .map((q, i) => `${i + 1}. ${q}`)
      .join('\n')}`;
  };

  const handleCopySummary = () => {
    const txt = buildSummaryText();
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(txt);
      setCopiedBanner(true);
      setTimeout(() => setCopiedBanner(false), 2500);
    } else {
      Share.share({ message: txt }).catch(() => {});
    }
  };

  const handlePrintSummary = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.print) {
      window.print();
    } else {
      handleCopySummary();
    }
  };

  const totalCount = report?.results.length || 0;
  const computedStatuses = (report?.results || []).map((r) => getDisplayStatus(r));
  const optimalCount = computedStatuses.filter((s) => s.key === 'normal').length;
  const attentionCount = computedStatuses.filter((s) => s.key !== 'normal').length;

  const activeTrend =
    trendSeries.find((m) => m.marker_code === selectedTrendCode) || trendSeries[0];

  return (
    <SafeAreaView style={styles.safeContainer}>
      <Stack.Screen
        options={{
          title: t('reportExtra.screenTitle'),
          headerTitleAlign: 'center',
          headerBackTitle: t('reportExtra.backToReports'),
          headerRight: () => (
            <TouchableOpacity
              style={styles.headerExportBtn}
              onPress={() => setShowDoctorModal(true)}
              activeOpacity={0.7}
            >
              <AuraIcon name="file-text" size={15} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.headerExportBtnText}>{t('reportExtra.doctorSheet')}</Text>
            </TouchableOpacity>
          ),
        }}
      />

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#0D9488" />
        </View>
      ) : loadError || !report ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: '#FEF2F2',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            <AuraIcon name="alert-triangle" size={26} color="#DC2626" strokeWidth={2} />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 6 }}>
            {t('reportExtra.unableToLoad')}
          </Text>
          <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 18, maxWidth: 340 }}>
            {loadError || t('reportExtra.reportNotFound')}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: '#0D9488',
              paddingHorizontal: 18,
              paddingVertical: 11,
              borderRadius: 12,
            }}
            onPress={() => router.replace('/(tabs)/reports')}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>{t('reportExtra.backToReports')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.topActionsBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.push('/(tabs)/reports')}
              activeOpacity={0.7}
            >
              <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.backButtonText}>{t('reportExtra.backToReports')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.trendsBtn}
              onPress={() => openTrendsModal(report?.results[0]?.marker_code)}
              activeOpacity={0.8}
            >
              <AuraIcon name="trending-up" size={14} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.trendsBtnText}>{t('reportExtra.trendsBtn')}</Text>
            </TouchableOpacity>
          </View>

          {/* Hero Header Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroBadge}>
                <AuraIcon name="activity" size={12} color="#0F766E" strokeWidth={2.2} />
                <Text style={styles.heroBadgeText}>{t('reportExtra.heroBadge')}</Text>
              </View>
              <View style={styles.completedBadge}>
                <AuraIcon name="check" size={12} color="#15803D" strokeWidth={2.5} />
                <Text style={styles.completedBadgeText}>{t('reportExtra.completedBadge')}</Text>
              </View>
            </View>

            <Text style={styles.heroTitle}>
              {report?.raw_extraction?.panel_name ||
                report?.raw_extraction?.lab_name ||
                (report?.file_path?.startsWith('manual://')
                  ? report.file_path.replace('manual://', '')
                  : null) ||
                t('reportExtra.comprehensivePanel')}
            </Text>
            <Text style={styles.heroDate}>{t('reportExtra.reportDate')} {report?.report_date}</Text>

            <View style={styles.metricsBar}>
              <View style={styles.metricItem}>
                <Text style={styles.metricNumber}>{totalCount}</Text>
                <Text style={styles.metricLabel}>{t('reportExtra.totalMarkers')}</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricItem}>
                <Text style={[styles.metricNumber, { color: '#059669' }]}>{optimalCount}</Text>
                <Text style={styles.metricLabel}>
                  {rangeMode === 'functional'
                    ? t('reportExtra.functionalOptimal')
                    : t('reportExtra.conventionalNormal')}
                </Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricItem}>
                <Text style={[styles.metricNumber, { color: '#D97706' }]}>{attentionCount}</Text>
                <Text style={styles.metricLabel}>{t('reportExtra.needsFocus')}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.consultReportBtn}
              onPress={handleConsultReport}
              activeOpacity={0.85}
            >
              <AuraIcon name="message-circle" size={15} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.consultReportBtnText}>{t('reportExtra.askAuraBtn')}</Text>
              <AuraIcon name="arrow-right" size={14} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* Range Toggle & Biomarker Table */}
          <View style={styles.card}>
            <View style={styles.tableTitleRow}>
              <View style={styles.titleWithIcon}>
                <AuraIcon name="activity" size={18} color="#0D9488" strokeWidth={2.2} />
                <Text style={styles.cardHeading}>{t('reportExtra.biomarkerSpectra')}</Text>
              </View>
              <Text style={styles.tableHint}>{t('reportExtra.tapToCalibrate')}</Text>
            </View>

            {/* Functional Optimal vs Conventional Toggle */}
            <View style={styles.rangeSwitch}>
              <TouchableOpacity
                style={[styles.rangeTab, rangeMode === 'functional' && styles.rangeTabActive]}
                onPress={() => setRangeMode('functional')}
              >
                <Text
                  style={[
                    styles.rangeTabText,
                    rangeMode === 'functional' && styles.rangeTabTextActive,
                  ]}
                >
                  {t('reportExtra.functionalTab')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.rangeTab, rangeMode === 'conventional' && styles.rangeTabActive]}
                onPress={() => setRangeMode('conventional')}
              >
                <Text
                  style={[
                    styles.rangeTabText,
                    rangeMode === 'conventional' && styles.rangeTabTextActive,
                  ]}
                >
                  {t('reportExtra.conventionalTab')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeadCell, { flex: 2.2 }]}>{t('reportExtra.tableBiomarker')}</Text>
                <Text style={[styles.tableHeadCell, { flex: 1.4 }]}>{t('reportExtra.tableValue')}</Text>
                <Text style={[styles.tableHeadCell, { flex: 1.8 }]}>{t('reportExtra.tableTarget')}</Text>
                <Text style={[styles.tableHeadCell, { flex: 1.3 }]}>{t('reportExtra.tableStatus')}</Text>
              </View>

              {report?.results.map((m) => {
                const bounds = getActiveBounds(m);
                const st = getDisplayStatus(m);
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={styles.tableRow}
                    onPress={() => handleOpenEdit(m)}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 2.2 }}>
                      <Text style={styles.markerName}>{m.marker_name}</Text>
                      <Text style={styles.tapToEdit}>
                        {m.user_corrected ? t('reportExtra.calibrated') : t('reportExtra.tapToEdit')}
                      </Text>
                    </View>

                    <View style={{ flex: 1.4 }}>
                      <Text style={styles.valueText}>
                        {m.value} <Text style={styles.unitText}>{m.unit}</Text>
                      </Text>
                    </View>

                    <View style={{ flex: 1.8, paddingRight: 6 }}>
                      <Text style={styles.refText}>
                        {bounds.low ?? '-'} – {bounds.high ?? '-'}
                      </Text>
                      <View style={styles.gaugeTrack}>
                        <View style={[styles.gaugeSegment, { flex: 1, backgroundColor: '#FEF3C7' }]} />
                        <View style={[styles.gaugeSegment, { flex: 2, backgroundColor: '#DCFCE7' }]} />
                        <View style={[styles.gaugeSegment, { flex: 1, backgroundColor: '#FEE2E2' }]} />
                        <View
                          style={[
                            styles.gaugePin,
                            { left: calculateGaugePercent(m.value, bounds.low, bounds.high) },
                          ]}
                        />
                      </View>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        st.key === 'low'
                          ? styles.statusBadgeLow
                          : st.key === 'high'
                          ? styles.statusBadgeHigh
                          : styles.statusBadgeNormal,
                        { flex: 1.3 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          st.key === 'low'
                            ? styles.statusTextLow
                            : st.key === 'high'
                            ? styles.statusTextHigh
                            : styles.statusTextNormal,
                        ]}
                      >
                        {st.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {report?.raw_extraction.summary_plain_language && (
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AuraIcon name="sparkles" size={18} color="#0284C7" strokeWidth={2.2} />
                <Text style={styles.cardHeading}>{t('reportExtra.execSummary')}</Text>
              </View>
              <Text style={styles.summaryBodyText}>
                {report.raw_extraction.summary_plain_language}
              </Text>
            </View>
          )}

          <View style={[styles.card, styles.modernCard]}>
            <View style={styles.perspectiveTagModern}>
              <AuraIcon name="microscope" size={13} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.perspectiveTagModernText}>{t('reportExtra.modernSection')}</Text>
            </View>
            <Text style={styles.perspectiveBody}>
              {renderInlineRichText(report?.raw_extraction.modern_perspective)}
            </Text>
          </View>

          <View style={[styles.card, styles.tcmCard]}>
            <View style={styles.perspectiveTagTcm}>
              <AuraIcon name="compass" size={13} color="#B45309" strokeWidth={2.2} />
              <Text style={styles.perspectiveTagTcmText}>{t('reportExtra.tcmSection')}</Text>
            </View>
            <Text style={styles.perspectiveBody}>
              {renderInlineRichText(report?.raw_extraction.traditional_tcm_perspective)}
            </Text>
          </View>

          {report?.raw_extraction.questions_for_doctor && (
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <AuraIcon name="message-circle" size={18} color="#7C3AED" strokeWidth={2.2} />
                <Text style={styles.cardHeading}>{t('reportExtra.doctorQuestions')}</Text>
              </View>
              {report.raw_extraction.questions_for_doctor.map((q, idx) => (
                <View key={idx} style={styles.questionItem}>
                  <Text style={styles.questionNumber}>{idx + 1}.</Text>
                  <Text style={styles.questionText}>"{q}"</Text>
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* Edit Biomarker & Reference Bounds Modal */}
      <Modal visible={Boolean(editingMarker)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{t('reportModal.editTitlePrefix')} {editingMarker?.marker_name}</Text>
              <TouchableOpacity onPress={() => setEditingMarker(null)}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              {t('reportModal.editSubtitle')}
            </Text>

            {editError && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{editError}</Text>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>{t('reportModal.numericValueLabel')}</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editValue}
                  onChangeText={setEditValue}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>{t('reportModal.unitLabel')}</Text>
                <TextInput style={styles.modalInput} value={editUnit} onChangeText={setEditUnit} />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>{t('reportModal.refLowLabel')}</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editRefLow}
                  onChangeText={setEditRefLow}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>{t('reportModal.refHighLabel')}</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editRefHigh}
                  onChangeText={setEditRefHigh}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditingMarker(null)}
              >
                <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveCorrection}
                disabled={savingEdit}
              >
                <Text style={styles.modalSaveText}>
                  {savingEdit ? t('reportModal.savingText') : t('reportExtra.saveCalibration')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Trajectory Trends Sparkline Modal */}
      <Modal visible={showTrendsModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxWidth: 540 }]}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AuraIcon name="trending-up" size={18} color="#0D9488" strokeWidth={2.2} />
                <Text style={styles.modalTitle}>{t('reportModal.trendsTitle')}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowTrendsModal(false)}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              {t('reportModal.trendsSub')}
            </Text>

            {loadingTrends ? (
              <View style={{ padding: 30, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0D9488" />
              </View>
            ) : trendsError ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#B91C1C', fontWeight: '600', textAlign: 'center' }}>
                  {trendsError}
                </Text>
              </View>
            ) : trendSeries.length === 0 ? (
              <View style={{ padding: 24, alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center' }}>
                  {t('reportModal.trendsEmpty')}
                </Text>
              </View>
            ) : (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {trendSeries.map((series) => {
                      const active = series.marker_code === activeTrend?.marker_code;
                      return (
                        <TouchableOpacity
                          key={series.marker_code}
                          style={[styles.trendTab, active && styles.trendTabActive]}
                          onPress={() => setSelectedTrendCode(series.marker_code)}
                        >
                          <Text style={[styles.trendTabText, active && styles.trendTabTextActive]}>
                            {series.marker_name.split('(')[0].trim()}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                {activeTrend && activeTrend.points.length > 0 && (() => {
                  const pts = activeTrend.points;
                  const vals = pts.map((p) => p.value);
                  const optLow = activeTrend.functional_low ?? Math.min(...vals);
                  const optHigh = activeTrend.functional_high ?? Math.max(...vals);
                  const yMin = Math.min(...vals, optLow) * 0.82;
                  const yMax = Math.max(...vals, optHigh) * 1.15;
                  const W = 440;
                  const H = 160;
                  const pX = 36;
                  const pY = 20;
                  const iW = W - pX * 2;
                  const iH = H - pY * 2;
                  const toY = (v: number) => pY + ((yMax - v) / (yMax - yMin || 1)) * iH;

                  const bandTop = toY(optHigh);
                  const bandBottom = toY(optLow);
                  const polyPts = pts
                    .map((p, i) => {
                      const x = pts.length === 1 ? W / 2 : pX + (i / (pts.length - 1)) * iW;
                      return `${x.toFixed(1)},${toY(p.value).toFixed(1)}`;
                    })
                    .join(' ');

                  return (
                    <View>
                      {Platform.OS === 'web' && (
                        <View style={styles.sparklineBox}>
                          <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
                            <rect
                              x={pX}
                              y={Math.min(bandTop, bandBottom)}
                              width={iW}
                              height={Math.max(4, Math.abs(bandBottom - bandTop))}
                              fill="#DCFCE7"
                              opacity={0.75}
                            />
                            <text x={pX + 4} y={bandTop + 12} fontSize="9" fill="#15803D" fontWeight="700">
                              Optimal: {optLow}–{optHigh} {activeTrend.unit}
                            </text>
                            {pts.length > 1 && (
                              <polyline
                                fill="none"
                                stroke="#0D9488"
                                strokeWidth="3"
                                points={polyPts}
                              />
                            )}
                            {pts.map((p, i) => {
                              const x =
                                pts.length === 1 ? W / 2 : pX + (i / (pts.length - 1)) * iW;
                              const y = toY(p.value);
                              return (
                                <g key={i}>
                                  <circle cx={x} cy={y} r="5" fill="#0D9488" stroke="#FFFFFF" strokeWidth="2" />
                                  <text
                                    x={x}
                                    y={y - 9}
                                    textAnchor="middle"
                                    fontSize="10"
                                    fontWeight="800"
                                    fill="#0F172A"
                                  >
                                    {p.value}
                                  </text>
                                  <text
                                    x={x}
                                    y={H - 4}
                                    textAnchor="middle"
                                    fontSize="9.5"
                                    fill="#64748B"
                                  >
                                    {p.date.slice(5)}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        </View>
                      )}
                      <View style={styles.trendPointsList}>
                        {pts.map((pt, i) => (
                          <View key={i} style={styles.trendPointPill}>
                            <Text style={styles.trendPointDate}>{pt.date}</Text>
                            <Text style={styles.trendPointVal}>
                              {pt.value} {activeTrend.unit}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })()}
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Doctor Summary Sheet Modal */}
      <Modal visible={showDoctorModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxWidth: 500 }]}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AuraIcon name="file-text" size={20} color="#0D9488" strokeWidth={2.2} />
                <Text style={styles.modalTitle}>{t('reportModal.doctorSheetTitle')}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowDoctorModal(false)}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>
              {t('reportModal.doctorSheetSub')}
            </Text>

            {copiedBanner && (
              <View style={styles.copiedToast}>
                <AuraIcon name="check-circle" size={14} color="#15803D" strokeWidth={2.2} />
                <Text style={styles.copiedToastText}>{t('reportModal.copiedBanner')}</Text>
              </View>
            )}

            <ScrollView style={{ maxHeight: 300, marginBottom: 16 }}>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>{t('reportModal.panelOverviewHead')}</Text>
                <Text style={styles.summaryText}>
                  {t('reportExtra.reportDate')} {report?.report_date} • {totalCount} {t('reportModal.markersWord')} ({attentionCount} {t('reportExtra.needsFocus')},{' '}
                  {optimalCount} {t('reportModal.optimalWord')})
                </Text>
              </View>

              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>{t('reportModal.allBiomarkersHead')} ({rangeMode.toUpperCase()})</Text>
                {report?.results.map((m, i) => {
                  const st = getDisplayStatus(m);
                  return (
                    <Text key={i} style={styles.summaryText}>
                      • {m.marker_name}: {m.value} {m.unit} ({st.label})
                    </Text>
                  );
                })}
              </View>

              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>{t('reportModal.questionsToAskHead')}</Text>
                {(report?.raw_extraction.questions_for_doctor || []).map((q, i) => (
                  <Text key={i} style={styles.summaryText}>
                    {i + 1}. {q}
                  </Text>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={handleCopySummary}>
                <Text style={styles.modalCancelText}>{t('reportModal.copySummaryBtn')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handlePrintSummary}>
                <AuraIcon name="printer" size={14} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.modalSaveText}>{t('reportModal.printShareBtn')}</Text>
              </TouchableOpacity>
            </View>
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
    paddingTop: Platform.OS === 'web' ? 20 : 10,
    paddingBottom: 40,
    maxWidth: 960,
    alignSelf: 'center',
    width: '100%',
  },
  headerExportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 12,
  },
  headerExportBtnText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  topActionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backButtonText: { fontSize: 14, fontWeight: '700', color: '#0D9488' },
  trendsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  trendsBtnText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  heroBadgeText: { fontSize: 10, fontWeight: '800', color: '#0F766E', letterSpacing: 0.5 },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  completedBadgeText: { fontSize: 10, fontWeight: '700', color: '#15803D' },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginBottom: 2 },
  heroDate: { fontSize: 13, color: '#64748B', marginBottom: 14 },
  metricsBar: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  metricItem: { alignItems: 'center' },
  metricNumber: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  metricLabel: { fontSize: 11, fontWeight: '600', color: '#64748B', marginTop: 2 },
  metricDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },
  consultReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 12,
    borderRadius: 12,
  },
  consultReportBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tableTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardHeading: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  tableHint: { fontSize: 12, color: '#0D9488', fontWeight: '600' },
  rangeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 4,
    marginBottom: 14,
  },
  rangeTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  rangeTabActive: { backgroundColor: '#FFFFFF' },
  rangeTabText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  rangeTabTextActive: { color: '#0F766E', fontWeight: '800' },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  table: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, overflow: 'hidden' },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableHeadCell: { fontSize: 10, fontWeight: '800', color: '#475569', letterSpacing: 0.5 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  markerName: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  tapToEdit: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  valueText: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  unitText: { fontSize: 11, fontWeight: '500', color: '#64748B' },
  refText: { fontSize: 11, color: '#64748B', marginBottom: 4 },
  gaugeTrack: {
    flexDirection: 'row',
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  gaugeSegment: { height: '100%' },
  gaugePin: {
    position: 'absolute',
    top: -2,
    width: 4,
    height: 9,
    borderRadius: 2,
    backgroundColor: '#0F172A',
  },
  statusBadge: { paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6, alignItems: 'center' },
  statusBadgeLow: { backgroundColor: '#FEF3C7' },
  statusBadgeNormal: { backgroundColor: '#DCFCE7' },
  statusBadgeHigh: { backgroundColor: '#FEE2E2' },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  statusTextLow: { color: '#B45309' },
  statusTextNormal: { color: '#15803D' },
  statusTextHigh: { color: '#B91C1C' },
  summaryBodyText: { fontSize: 14, color: '#334155', lineHeight: 22 },
  modernCard: { backgroundColor: '#F0FDFA', borderColor: '#99F6E4' },
  perspectiveTagModern: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  perspectiveTagModernText: { fontSize: 11, fontWeight: '800', color: '#0F766E' },
  tcmCard: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  perspectiveTagTcm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  perspectiveTagTcmText: { fontSize: 11, fontWeight: '800', color: '#B45309' },
  perspectiveBody: { fontSize: 14, color: '#334155', lineHeight: 22 },
  questionItem: { flexDirection: 'row', marginBottom: 8, paddingLeft: 4 },
  questionNumber: { fontSize: 14, fontWeight: '700', color: '#0D9488', marginRight: 8 },
  questionText: { flex: 1, fontSize: 13, color: '#334155', lineHeight: 20, fontStyle: 'italic' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    width: '100%',
    maxWidth: 460,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 12, color: '#64748B', marginBottom: 14 },
  modalLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 5, marginTop: 8 },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
  },
  errorBanner: { backgroundColor: '#FEF2F2', borderRadius: 8, padding: 8, marginBottom: 8 },
  errorBannerText: { fontSize: 12, color: '#B91C1C', fontWeight: '600' },
  modalBtnRow: { flexDirection: 'row', gap: 12, marginTop: 18 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  modalSaveBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalSaveText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  copiedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    padding: 9,
    marginBottom: 10,
  },
  copiedToastText: { fontSize: 12, fontWeight: '700', color: '#15803D' },
  summaryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryLabel: { fontSize: 10, fontWeight: '800', color: '#0D9488', marginBottom: 4 },
  summaryText: { fontSize: 12, color: '#334155', lineHeight: 18 },
  trendTab: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  trendTabActive: { backgroundColor: '#0D9488' },
  trendTabText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  trendTabTextActive: { color: '#FFFFFF' },
  sparklineBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  trendPointsList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  trendPointPill: {
    backgroundColor: '#F0FDFA',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  trendPointDate: { fontSize: 10, color: '#64748B', fontWeight: '600' },
  trendPointVal: { fontSize: 13, fontWeight: '800', color: '#0F766E' },
});
