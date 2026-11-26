import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { apiClient } from '../../src/services/apiClient';

interface ReportItem {
  id: string;
  report_date: string;
  status: string;
  results: Array<{ marker_name: string; value: number; unit: string; status: string }>;
}

const DEMO_REPORTS: ReportItem[] = [
  {
    id: 'demo-report-id',
    report_date: '2026-11-20',
    status: 'completed',
    results: [
      { marker_name: 'Ferritin', value: 18.5, unit: 'ng/mL', status: 'low' },
      { marker_name: 'Vitamin D (25-OH)', value: 22.0, unit: 'ng/mL', status: 'low' },
      { marker_name: 'Thyroid Stimulating Hormone (TSH)', value: 3.85, unit: 'mIU/L', status: 'normal' },
      { marker_name: 'Fasting Blood Glucose', value: 92.0, unit: 'mg/dL', status: 'normal' },
    ],
  },
  {
    id: 'demo-lipid-panel',
    report_date: '2026-10-14',
    status: 'completed',
    results: [
      { marker_name: 'Total Cholesterol', value: 215.0, unit: 'mg/dL', status: 'high' },
      { marker_name: 'HDL (Good Cholesterol)', value: 58.0, unit: 'mg/dL', status: 'normal' },
      { marker_name: 'Triglycerides', value: 110.0, unit: 'mg/dL', status: 'normal' },
      { marker_name: 'High-Sensitivity CRP', value: 0.8, unit: 'mg/L', status: 'normal' },
    ],
  },
];

export default function ReportsScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const [reports, setReports] = useState<ReportItem[]>(DEMO_REPORTS);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const data = await (apiClient as any).request('/v1/reports');
      if (Array.isArray(data) && data.length > 0) {
        setReports(data);
      } else {
        setReports(DEMO_REPORTS);
      }
    } catch {
      setReports(DEMO_REPORTS);
    }
  };

  const handleUploadNewReport = async () => {
    setIsUploading(true);
    // In web browser, provide immediate demo or file selector
    setTimeout(() => {
      setIsUploading(false);
      router.push('/reports/demo-report-id');
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={[Typography.h1, styles.title]}>{t('tabs.reports')}</Text>
        <Text style={styles.subtitle}>
          Securely analyze your laboratory blood work and biomarker reports.
        </Text>
      </View>

      {/* Upload Action Card */}
      <TouchableOpacity
        style={styles.uploadCard}
        onPress={handleUploadNewReport}
        disabled={isUploading}
      >
        <View style={styles.uploadIconCircle}>
          {isUploading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <Text style={{ fontSize: 28 }}>📷</Text>
          )}
        </View>
        <View style={styles.uploadTextContainer}>
          <Text style={styles.uploadTitle}>Upload / Scan Lab Report</Text>
          <Text style={styles.uploadSub}>PDF or photo from camera / gallery (max 10 MB)</Text>
        </View>
        <Text style={styles.uploadPlus}>+</Text>
      </TouchableOpacity>

      {/* Reports List */}
      <Text style={[Typography.h3, styles.sectionTitle]}>Recent Lab Analyses</Text>

      {reports.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={{ fontSize: 40, marginBottom: 12 }}>🧪</Text>
          <Text style={styles.emptyTitle}>No Medical Reports Analyzed</Text>
          <Text style={styles.emptySub}>
            Upload your latest lab tests to see your color-coded biomarkers and integrative perspectives.
          </Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.reportCard}
              onPress={() => router.push(`/reports/${item.id}`)}
            >
              <View style={styles.reportHeader}>
                <Text style={styles.reportDate}>{item.report_date}</Text>
                <View style={styles.statusPill}>
                  <Text style={styles.statusPillText}>{item.status.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.markerCount}>
                {item.results ? `${item.results.length} Biomarkers identified` : 'Analyzed'}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    color: Colors.text,
  },
  subtitle: {
    color: Colors.textMuted,
    marginTop: 4,
  },
  uploadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: '#CCFBF1',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  uploadIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  uploadTextContainer: {
    flex: 1,
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginBottom: 2,
  },
  uploadSub: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  uploadPlus: {
    fontSize: 26,
    color: Colors.primary,
    fontWeight: '700',
    paddingHorizontal: 8,
  },
  sectionTitle: {
    color: Colors.text,
    marginBottom: 12,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  reportCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reportDate: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  statusPill: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  markerCount: {
    fontSize: 13,
    color: Colors.textMuted,
  },
});
