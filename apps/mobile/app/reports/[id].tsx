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
  Alert,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { apiClient } from '../../src/services/apiClient';
import AuraIcon from '../../src/components/AuraIcon';

interface BiomarkerItem {
  id: string;
  marker_code: string;
  marker_name: string;
  value: number;
  unit: string;
  ref_low?: number;
  ref_high?: number;
  status: 'low' | 'normal' | 'high' | 'unknown';
  user_corrected: boolean;
}

interface ReportDetail {
  id: string;
  report_date: string;
  results: BiomarkerItem[];
  raw_extraction: {
    summary_plain_language?: string;
    modern_perspective?: string;
    traditional_tcm_perspective?: string;
    suggested_follow_up?: string[];
    questions_for_doctor?: string[];
  };
}

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit modal state
  const [editingMarker, setEditingMarker] = useState<BiomarkerItem | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editUnit, setEditUnit] = useState('');

  useEffect(() => {
    loadReport();
  }, [id]);

  const loadReport = async () => {
    try {
      const data = await (apiClient as any).request(`/v1/reports/${id}`);
      setReport(data);
    } catch {
      setReport({
        id: id || 'demo-report-id',
        report_date: '2026-11-20',
        results: [
          {
            id: '1',
            marker_code: 'FERRITIN',
            marker_name: 'Ferritin (Iron Reserve)',
            value: 18.5,
            unit: 'ng/mL',
            ref_low: 20.0,
            ref_high: 200.0,
            status: 'low',
            user_corrected: false,
          },
          {
            id: '2',
            marker_code: 'TSH',
            marker_name: 'Thyroid Stimulating Hormone (TSH)',
            value: 3.85,
            unit: 'mIU/L',
            ref_low: 0.45,
            ref_high: 4.5,
            status: 'normal',
            user_corrected: false,
          },
          {
            id: '3',
            marker_code: 'VIT_D_25OH',
            marker_name: 'Vitamin D (25-OH)',
            value: 22.0,
            unit: 'ng/mL',
            ref_low: 30.0,
            ref_high: 100.0,
            status: 'low',
            user_corrected: false,
          },
          {
            id: '4',
            marker_code: 'CRP_HS',
            marker_name: 'hs-CRP (Systemic Inflammation)',
            value: 0.8,
            unit: 'mg/L',
            ref_low: 0.0,
            ref_high: 3.0,
            status: 'normal',
            user_corrected: false,
          },
        ],
        raw_extraction: {
          summary_plain_language:
            'Your lab panel indicates depleted iron reserves (Ferritin 18.5 ng/mL) and insufficient Vitamin D (22 ng/mL), with healthy low systemic vascular inflammation.',
          modern_perspective:
            'Depleted ferritin directly impairs tissue oxygenation and thyroid enzyme deiodinase activity. Optimal functional medicine ferritin levels are targeted between 50–90 ng/mL for sustained cellular energy.',
          traditional_tcm_perspective:
            'In TCM, low ferritin signifies Spleen Qi and Blood deficiency. The Spleen is viewed as the manufacturer of Blood; warming, cooked, nutrient-rich foods nourish this vital constitutional process.',
          suggested_follow_up: [
            'Discuss gentle iron bisglycinate with Vitamin C with your physician.',
            'Include organic bone broths, lentils, and dark leafy greens.',
            'Retest ferritin and iron saturation in 8 to 12 weeks.',
          ],
          questions_for_doctor: [
            'Does my ferritin level explain my morning fatigue, and should I start iron supplementation?',
            'What target Vitamin D level should we aim for over the next 3 months?',
            'Could we evaluate free active thyroid hormones (Free T3, Free T4) alongside TSH?',
          ],
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (marker: BiomarkerItem) => {
    setEditingMarker(marker);
    setEditValue(String(marker.value));
    setEditUnit(marker.unit);
  };

  const handleSaveCorrection = async () => {
    if (!editingMarker) return;
    const numVal = parseFloat(editValue);
    if (isNaN(numVal)) {
      Alert.alert('Invalid Value', 'Please enter a valid numeric value.');
      return;
    }

    try {
      await (apiClient as any).request(`/v1/reports/${id}/results/${editingMarker.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ value: numVal, unit: editUnit }),
      });
    } catch {}

    if (report) {
      const updatedResults = report.results.map((r) =>
        r.id === editingMarker.id
          ? {
              ...r,
              value: numVal,
              unit: editUnit,
              status:
                r.ref_low && numVal < r.ref_low
                  ? ('low' as const)
                  : r.ref_high && numVal > r.ref_high
                  ? ('high' as const)
                  : ('normal' as const),
              user_corrected: true,
            }
          : r
      );
      setReport({ ...report, results: updatedResults });
    }

    setEditingMarker(null);
  };

  const getStatusBadgeStyle = (status: string) => {
    if (status === 'low') return styles.statusBadgeLow;
    if (status === 'high') return styles.statusBadgeHigh;
    return styles.statusBadgeNormal;
  };

  const getStatusTextStyle = (status: string) => {
    if (status === 'low') return styles.statusTextLow;
    if (status === 'high') return styles.statusTextHigh;
    return styles.statusTextNormal;
  };

  const totalCount = report?.results.length || 0;
  const attentionCount = report?.results.filter((r) => r.status === 'low' || r.status === 'high').length || 0;
  const optimalCount = report?.results.filter((r) => r.status === 'normal').length || 0;

  return (
    <SafeAreaView style={styles.safeContainer}>
      <Stack.Screen
        options={{
          title: 'Biomarker Report',
          headerTitleAlign: 'center',
          headerBackTitle: 'Reports',
        }}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Navigation Breadcrumb */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push('/(tabs)/reports')}
          activeOpacity={0.7}
        >
          <AuraIcon name="arrow-left" size={16} color="#0D9488" strokeWidth={2.2} />
          <Text style={styles.backButtonText}>Back to Lab Reports</Text>
        </TouchableOpacity>

        {/* Hero Header Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroBadge}>
              <AuraIcon name="activity" size={12} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.heroBadgeText}>LABORATORY PANEL ANALYSIS</Text>
            </View>
            <View style={styles.completedBadge}>
              <AuraIcon name="check" size={12} color="#15803D" strokeWidth={2.5} />
              <Text style={styles.completedBadgeText}>COMPLETED</Text>
            </View>
          </View>

          <Text style={styles.heroTitle}>Comprehensive Biomarker Panel</Text>
          <Text style={styles.heroDate}>Report Date: {report?.report_date}</Text>

          {/* Quick Metrics Bar */}
          <View style={styles.metricsBar}>
            <View style={styles.metricItem}>
              <Text style={styles.metricNumber}>{totalCount}</Text>
              <Text style={styles.metricLabel}>Total Markers</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={[styles.metricNumber, { color: '#059669' }]}>{optimalCount}</Text>
              <Text style={styles.metricLabel}>Optimal Range</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={[styles.metricNumber, { color: '#D97706' }]}>{attentionCount}</Text>
              <Text style={styles.metricLabel}>Needs Focus</Text>
            </View>
          </View>
        </View>

        {/* Biomarkers Table */}
        <View style={styles.card}>
          <View style={styles.tableTitleRow}>
            <View style={styles.titleWithIcon}>
              <AuraIcon name="activity" size={18} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.cardHeading}>Biomarkers & Reference Ranges</Text>
            </View>
            <Text style={styles.tableHint}>Tap row to edit</Text>
          </View>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeadCell, { flex: 2.2 }]}>BIOMARKER</Text>
              <Text style={[styles.tableHeadCell, { flex: 1.5 }]}>VALUE</Text>
              <Text style={[styles.tableHeadCell, { flex: 1.5 }]}>REFERENCE</Text>
              <Text style={[styles.tableHeadCell, { flex: 1.2 }]}>STATUS</Text>
            </View>

            {report?.results.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={styles.tableRow}
                onPress={() => handleOpenEdit(m)}
                activeOpacity={0.7}
              >
                <View style={{ flex: 2.2 }}>
                  <Text style={styles.markerName}>{m.marker_name}</Text>
                  {m.user_corrected ? (
                    <View style={styles.editRow}>
                      <AuraIcon name="edit" size={11} color="#0D9488" strokeWidth={2} />
                      <Text style={styles.correctedTag}>edited</Text>
                    </View>
                  ) : (
                    <Text style={styles.tapToEdit}>tap to edit</Text>
                  )}
                </View>

                <Text style={[styles.cellText, { flex: 1.5, fontWeight: '700' }]}>
                  {m.value} {m.unit}
                </Text>

                <Text style={[styles.cellText, styles.refText, { flex: 1.5 }]}>
                  {m.ref_low} – {m.ref_high}
                </Text>

                <View style={[styles.statusBadge, getStatusBadgeStyle(m.status), { flex: 1.2 }]}>
                  <Text style={[styles.statusBadgeText, getStatusTextStyle(m.status)]}>
                    {m.status === 'low' ? '↓ LOW' : m.status === 'high' ? '↑ HIGH' : '✓ NORMAL'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Plain Language Summary */}
        {report?.raw_extraction.summary_plain_language && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <AuraIcon name="sparkles" size={18} color="#0284C7" strokeWidth={2.2} />
              <Text style={styles.cardHeading}>Executive Summary</Text>
            </View>
            <Text style={styles.summaryBodyText}>
              {report.raw_extraction.summary_plain_language}
            </Text>
          </View>
        )}

        {/* Dual Perspectives: Modern Functional Medicine */}
        <View style={[styles.card, styles.modernCard]}>
          <View style={styles.perspectiveTagModern}>
            <AuraIcon name="microscope" size={13} color="#0F766E" strokeWidth={2.2} />
            <Text style={styles.perspectiveTagModernText}>MODERN & FUNCTIONAL MEDICINE</Text>
          </View>
          <Text style={styles.perspectiveBody}>
            {report?.raw_extraction.modern_perspective}
          </Text>
        </View>

        {/* Dual Perspectives: Traditional Chinese Medicine (TCM) */}
        <View style={[styles.card, styles.tcmCard]}>
          <View style={styles.perspectiveTagTcm}>
            <AuraIcon name="compass" size={13} color="#B45309" strokeWidth={2.2} />
            <Text style={styles.perspectiveTagTcmText}>TRADITIONAL CHINESE MEDICINE (TCM)</Text>
          </View>
          <Text style={styles.perspectiveBody}>
            {report?.raw_extraction.traditional_tcm_perspective}
          </Text>
        </View>

        {/* Questions for Your Doctor */}
        {report?.raw_extraction.questions_for_doctor && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <AuraIcon name="message-circle" size={18} color="#7C3AED" strokeWidth={2.2} />
              <Text style={styles.cardHeading}>Questions for Your Healthcare Provider</Text>
            </View>
            <Text style={styles.cardSubheading}>
              Empower your clinical consultation with targeted evidence-informed questions:
            </Text>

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

      {/* Value Edit Modal */}
      <Modal visible={Boolean(editingMarker)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>
                Edit {editingMarker?.marker_name}
              </Text>
              <TouchableOpacity onPress={() => setEditingMarker(null)} activeOpacity={0.7}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>
              Manually correct misread OCR values or laboratory reference intervals.
            </Text>

            <Text style={styles.modalLabel}>Biomarker Numeric Value</Text>
            <TextInput
              style={styles.modalInput}
              value={editValue}
              onChangeText={setEditValue}
              keyboardType="numeric"
            />

            <Text style={styles.modalLabel}>Measurement Unit</Text>
            <TextInput
              style={styles.modalInput}
              value={editUnit}
              onChangeText={setEditUnit}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditingMarker(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveCorrection}
                activeOpacity={0.8}
              >
                <Text style={styles.modalSaveText}>Save Correction</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingTop: Platform.OS === 'web' ? 20 : 10,
    paddingBottom: 40,
    maxWidth: 960,
    alignSelf: 'center',
    width: '100%',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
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
  heroBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0F766E',
    letterSpacing: 0.5,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  completedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  heroDate: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16,
  },
  metricsBar: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  tableTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  tableHint: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
  },
  cardSubheading: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 14,
    lineHeight: 18,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  table: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tableHeadCell: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  markerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  correctedTag: {
    fontSize: 10,
    color: '#0D9488',
    fontWeight: '600',
  },
  tapToEdit: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
  },
  cellText: {
    fontSize: 13,
    color: '#334155',
  },
  refText: {
    fontSize: 12,
    color: '#64748B',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusBadgeLow: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgeNormal: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgeHigh: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusTextLow: {
    color: '#B45309',
  },
  statusTextNormal: {
    color: '#15803D',
  },
  statusTextHigh: {
    color: '#B91C1C',
  },
  summaryBodyText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 22,
  },
  modernCard: {
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
  },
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
  perspectiveTagModernText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  tcmCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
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
  perspectiveTagTcmText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  perspectiveBody: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 22,
  },
  questionItem: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 4,
  },
  questionNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
    marginRight: 8,
  },
  questionText: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 24,
    width: '100%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    marginTop: 8,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0F172A',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  modalSaveBtn: {
    flex: 1,
    backgroundColor: '#0D9488',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
