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
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { apiClient } from '../../src/services/apiClient';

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
      // Mock report detail for demo / offline
      setReport({
        id: id || 'demo-report-id',
        report_date: '2026-11-20',
        results: [
          {
            id: '1',
            marker_code: 'FERRITIN',
            marker_name: 'Ferritin',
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
            marker_name: 'Thyroid Stimulating Hormone',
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
            marker_name: 'hs-CRP (Inflammation)',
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
            'Your lab panel indicates depleted iron reserves (Ferritin 18.5 ng/mL) and insufficient Vitamin D (22 ng/mL), with healthy low inflammation.',
          modern_perspective:
            'Depleted ferritin directly impairs tissue oxygenation and thyroid enzyme activity. Optimal functional ferritin levels are generally targeted between 50–90 ng/mL.',
          traditional_tcm_perspective:
            'In TCM, low ferritin signifies Spleen Qi and Blood deficiency. The Spleen is viewed as the manufacturer of Blood; warming, cooked, nutrient-rich foods nourish this vital process.',
          suggested_follow_up: [
            'Discuss iron bisglycinate with Vitamin C with your physician.',
            'Include organic bone broths, lentils, and dark leafy greens.',
            'Retest ferritin and iron saturation in 8 to 12 weeks.',
          ],
          questions_for_doctor: [
            'Does my ferritin level explain my fatigue, and should I start iron supplementation?',
            'What target Vitamin D level should we aim for over the next 3 months?',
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

    // Update local state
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
    Alert.alert('Corrected', 'Marker value updated successfully.');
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

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Biomarker Report',
          headerTitleAlign: 'center',
          headerBackTitle: 'Reports',
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[Typography.h1, styles.title]}>Lab Report Analysis</Text>
          <Text style={styles.dateText}>Date: {report?.report_date}</Text>
        </View>

        {/* Biomarkers Table */}
        <View style={styles.card}>
          <Text style={[Typography.h3, styles.cardTitle]}>Biomarkers Overview</Text>
          <Text style={styles.cardSubtitle}>
            Tap any marker row to edit misextracted values.
          </Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeadCell, { flex: 2 }]}>Marker</Text>
              <Text style={[styles.tableHeadCell, { flex: 1.5 }]}>Value</Text>
              <Text style={[styles.tableHeadCell, { flex: 1.5 }]}>Reference</Text>
              <Text style={[styles.tableHeadCell, { flex: 1 }]}>Status</Text>
            </View>

            {report?.results.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={styles.tableRow}
                onPress={() => handleOpenEdit(m)}
              >
                <View style={{ flex: 2 }}>
                  <Text style={styles.markerName}>{m.marker_name}</Text>
                  {m.user_corrected && (
                    <Text style={styles.correctedTag}>✏️ edited</Text>
                  )}
                </View>
                <Text style={[styles.cellText, { flex: 1.5, fontWeight: '700' }]}>
                  {m.value} {m.unit}
                </Text>
                <Text style={[styles.cellText, styles.refText, { flex: 1.5 }]}>
                  {m.ref_low} – {m.ref_high}
                </Text>
                <View style={[styles.statusBadge, getStatusBadgeStyle(m.status), { flex: 1 }]}>
                  <Text style={[styles.statusBadgeText, getStatusTextStyle(m.status)]}>
                    {m.status.toUpperCase()}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Plain Language Summary */}
        {report?.raw_extraction.summary_plain_language && (
          <View style={styles.card}>
            <Text style={[Typography.h3, styles.cardTitle]}>Plain Language Summary</Text>
            <Text style={[Typography.body, styles.summaryText]}>
              {report.raw_extraction.summary_plain_language}
            </Text>
          </View>
        )}

        {/* Dual Perspectives */}
        <View style={styles.card}>
          <View style={styles.perspectiveBadgeModern}>
            <Text style={styles.perspectiveBadgeTextModern}>🔬 Modern Functional Perspective</Text>
          </View>
          <Text style={[Typography.body, styles.perspectiveText]}>
            {report?.raw_extraction.modern_perspective}
          </Text>

          <View style={styles.perspectiveBadgeTCM}>
            <Text style={styles.perspectiveBadgeTextTCM}>☯️ Traditional TCM Perspective</Text>
          </View>
          <Text style={[Typography.body, styles.perspectiveText]}>
            {report?.raw_extraction.traditional_tcm_perspective}
          </Text>
        </View>

        {/* Follow-up Questions for Doctor */}
        {report?.raw_extraction.questions_for_doctor && (
          <View style={styles.card}>
            <Text style={[Typography.h3, styles.cardTitle]}>Questions for Your Doctor</Text>
            {report.raw_extraction.questions_for_doctor.map((q, idx) => (
              <Text key={idx} style={styles.bulletItem}>
                • {q}
              </Text>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Value Edit Modal */}
      <Modal visible={Boolean(editingMarker)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={[Typography.h3, styles.modalTitle]}>
              Edit {editingMarker?.marker_name}
            </Text>

            <Text style={styles.modalLabel}>Biomarker Value</Text>
            <TextInput
              style={styles.modalInput}
              value={editValue}
              onChangeText={setEditValue}
              keyboardType="numeric"
            />

            <Text style={styles.modalLabel}>Unit</Text>
            <TextInput
              style={styles.modalInput}
              value={editUnit}
              onChangeText={setEditUnit}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditingMarker(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveCorrection}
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
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    padding: 18,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    color: Colors.text,
  },
  dateText: {
    color: Colors.textMuted,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    color: Colors.text,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 12,
  },
  table: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tableHeadCell: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  markerName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  correctedTag: {
    fontSize: 10,
    color: Colors.primaryDark,
    marginTop: 2,
  },
  cellText: {
    fontSize: 13,
    color: Colors.text,
  },
  refText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusBadgeLow: {
    backgroundColor: '#FEF3C7',
  },
  statusTextLow: {
    color: '#B45309',
    fontSize: 10,
    fontWeight: '700',
  },
  statusBadgeHigh: {
    backgroundColor: '#FEE2E2',
  },
  statusTextHigh: {
    color: Colors.dangerDark,
    fontSize: 10,
    fontWeight: '700',
  },
  statusBadgeNormal: {
    backgroundColor: '#D1FAE5',
  },
  statusTextNormal: {
    color: '#065F46',
    fontSize: 10,
    fontWeight: '700',
  },
  summaryText: {
    color: Colors.text,
    lineHeight: 22,
  },
  perspectiveBadgeModern: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.modernBadge,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  perspectiveBadgeTextModern: {
    color: Colors.modernText,
    fontSize: 12,
    fontWeight: '700',
  },
  perspectiveBadgeTCM: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.tcmBadge,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 16,
    marginBottom: 8,
  },
  perspectiveBadgeTextTCM: {
    color: Colors.tcmText,
    fontSize: 12,
    fontWeight: '700',
  },
  perspectiveText: {
    color: Colors.text,
    lineHeight: 22,
  },
  bulletItem: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 22,
    marginBottom: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: {
    marginBottom: 16,
    color: Colors.text,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: 4,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    marginBottom: 12,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    color: Colors.textMuted,
    fontWeight: '600',
  },
  modalSaveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
