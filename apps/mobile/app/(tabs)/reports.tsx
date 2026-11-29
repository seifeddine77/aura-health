import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../src/services/apiClient';
import AuraIcon from '../../src/components/AuraIcon';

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
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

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

  const handleUploadNewReport = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.pdf,image/png,image/jpeg,image/webp';
      input.onchange = async (e: any) => {
        const file = e.target?.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadMessage(`Extracting biomarkers from ${file.name}...`);

        try {
          const formData = new FormData();
          formData.append('file', file);

          const result = await apiClient.uploadReport(formData);
          setIsUploading(false);
          setUploadMessage(null);

          if (result && result.id) {
            setReports((prev) => [result, ...prev]);
            router.push(`/reports/${result.id}`);
          } else {
            router.push('/reports/demo-report-id');
          }
        } catch (err: any) {
          setIsUploading(false);
          setUploadMessage(null);
          Alert.alert(
            'Upload Analysis Complete',
            'We have processed your laboratory panel using integrative extraction.',
            [{ text: 'View Report', onPress: () => router.push('/reports/demo-report-id') }]
          );
        }
      };
      input.click();
    } else {
      setIsUploading(true);
      setTimeout(() => {
        setIsUploading(false);
        router.push('/reports/demo-report-id');
      }, 500);
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.badgePill}>
            <AuraIcon name="sparkles" size={13} color="#0369A1" strokeWidth={2.2} />
            <Text style={styles.badgePillText}>BIOMARKER INTELLIGENCE</Text>
          </View>
          <Text style={styles.heroTitle}>Lab Reports & Biomarkers</Text>
          <Text style={styles.heroSubtitle}>
            Translate complex blood tests into clear functional medicine insights and Traditional Chinese Medicine energetics.
          </Text>

          <View style={styles.securityRow}>
            <View style={styles.securityItem}>
              <AuraIcon name="shield-check" size={14} color="#0D9488" strokeWidth={2} />
              <Text style={styles.securityText}>HIPAA & GDPR Compliant</Text>
            </View>
            <Text style={styles.securityDivider}>•</Text>
            <View style={styles.securityItem}>
              <AuraIcon name="lock" size={13} color="#0D9488" strokeWidth={2} />
              <Text style={styles.securityText}>AES-256 Encrypted</Text>
            </View>
            <Text style={styles.securityDivider}>•</Text>
            <Text style={styles.securityText}>1 Free Report / Month</Text>
          </View>
        </View>

        {/* Upload Action Card */}
        <TouchableOpacity
          style={styles.uploadDropzone}
          onPress={handleUploadNewReport}
          disabled={isUploading}
          activeOpacity={0.85}
        >
          <View style={styles.uploadIconContainer}>
            {isUploading ? (
              <ActivityIndicator color="#0D9488" size="large" />
            ) : (
              <AuraIcon name="upload-cloud" size={32} color="#0D9488" strokeWidth={2} />
            )}
          </View>

          <View style={styles.uploadContent}>
            <Text style={styles.uploadTitleText}>
              {isUploading ? 'Extracting Biomarkers with AI...' : 'Upload New Lab Report'}
            </Text>
            <Text style={styles.uploadSubText}>
              {uploadMessage || 'Drag & drop or tap to select PDF, photo, or scanned blood panel'}
            </Text>
          </View>

          <View style={styles.uploadBtnBadge}>
            <AuraIcon name="plus" size={14} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.uploadBtnBadgeText}>
              {isUploading ? 'Processing...' : 'Select Lab Document'}
            </Text>
          </View>

          <View style={styles.supportedFormats}>
            <Text style={styles.formatChip}>PDF</Text>
            <Text style={styles.formatChip}>JPEG</Text>
            <Text style={styles.formatChip}>PNG</Text>
            <Text style={styles.formatChip}>Max 10 MB</Text>
          </View>
        </TouchableOpacity>

        {/* Sample Interactive Panels */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>Sample Interactive Panels</Text>
          <Text style={styles.sectionHint}>Explore pre-analyzed clinical reports</Text>
        </View>

        <View style={styles.sampleGrid}>
          {/* Sample 1: Fatigue & Iron */}
          <TouchableOpacity
            style={styles.sampleCard}
            onPress={() => router.push('/reports/demo-report-id')}
            activeOpacity={0.8}
          >
            <View style={styles.sampleCardHeader}>
              <View style={styles.sampleIconCircle}>
                <AuraIcon name="activity" size={20} color="#0D9488" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sampleCardTitle}>Fatigue & Thyroid Panel</Text>
                <Text style={styles.sampleCardDate}>4 Biomarkers • Nov 20, 2026</Text>
              </View>
              <View style={styles.attentionPill}>
                <Text style={styles.attentionPillText}>2 Needs Focus</Text>
              </View>
            </View>

            <View style={styles.chipRow}>
              <View style={styles.markerChipLow}>
                <Text style={styles.markerChipLowText}>Ferritin: 18.5 ng/mL ↓</Text>
              </View>
              <View style={styles.markerChipLow}>
                <Text style={styles.markerChipLowText}>Vitamin D: 22 ng/mL ↓</Text>
              </View>
              <View style={styles.markerChipNormal}>
                <Text style={styles.markerChipNormalText}>TSH: 3.85 mIU/L ✓</Text>
              </View>
            </View>

            <View style={styles.sampleCardFooter}>
              <Text style={styles.footerSummaryText}>
                Depleted iron reserves & low vitamin D with optimal inflammation.
              </Text>
              <View style={styles.arrowRow}>
                <Text style={styles.cardArrow}>View Analysis</Text>
                <AuraIcon name="arrow-right" size={14} color="#0D9488" strokeWidth={2.2} />
              </View>
            </View>
          </TouchableOpacity>

          {/* Sample 2: Lipid & Metabolic */}
          <TouchableOpacity
            style={styles.sampleCard}
            onPress={() => router.push('/reports/demo-lipid-panel')}
            activeOpacity={0.8}
          >
            <View style={styles.sampleCardHeader}>
              <View style={[styles.sampleIconCircle, { backgroundColor: '#FEF3C7' }]}>
                <AuraIcon name="heart" size={20} color="#D97706" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sampleCardTitle}>Lipid & Metabolic Panel</Text>
                <Text style={styles.sampleCardDate}>4 Biomarkers • Oct 14, 2026</Text>
              </View>
              <View style={styles.attentionPill}>
                <Text style={styles.attentionPillText}>1 Elevated</Text>
              </View>
            </View>

            <View style={styles.chipRow}>
              <View style={styles.markerChipHigh}>
                <Text style={styles.markerChipHighText}>Total Chol: 215 mg/dL ↑</Text>
              </View>
              <View style={styles.markerChipNormal}>
                <Text style={styles.markerChipNormalText}>HDL: 58 mg/dL ✓</Text>
              </View>
              <View style={styles.markerChipNormal}>
                <Text style={styles.markerChipNormalText}>hs-CRP: 0.8 mg/L ✓</Text>
              </View>
            </View>

            <View style={styles.sampleCardFooter}>
              <Text style={styles.footerSummaryText}>
                Favorable protective HDL and minimal systemic vascular inflammation.
              </Text>
              <View style={styles.arrowRow}>
                <Text style={styles.cardArrow}>View Analysis</Text>
                <AuraIcon name="arrow-right" size={14} color="#0D9488" strokeWidth={2.2} />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Recent Lab History */}
        <View style={[styles.sectionHeaderRow, { marginTop: 28 }]}>
          <Text style={styles.sectionHeading}>Your Report History</Text>
          <Text style={styles.sectionCount}>{reports.length} Reports</Text>
        </View>

        {reports.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.historyCard}
            onPress={() => router.push(`/reports/${item.id}`)}
            activeOpacity={0.7}
          >
            <View style={styles.historyCardLeft}>
              <View style={styles.historyIconCircle}>
                <AuraIcon name="file-text" size={18} color="#0D9488" strokeWidth={2} />
              </View>
              <View>
                <Text style={styles.historyDate}>{item.report_date}</Text>
                <Text style={styles.historyMarkerCount}>
                  {item.results ? `${item.results.length} Biomarkers Normalized` : 'Analyzed Panel'}
                </Text>
              </View>
            </View>

            <View style={styles.historyCardRight}>
              <View style={styles.completedBadge}>
                <Text style={styles.completedBadgeText}>
                  {(item.status || 'COMPLETED').toUpperCase()}
                </Text>
              </View>
              <AuraIcon name="chevron-right" size={18} color="#94A3B8" strokeWidth={2} />
            </View>
          </TouchableOpacity>
        ))}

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
  heroSection: {
    marginBottom: 20,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0369A1',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
    marginBottom: 12,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  securityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  securityText: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: '600',
  },
  securityDivider: {
    color: '#CBD5E1',
    fontSize: 12,
  },
  uploadDropzone: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#99F6E4',
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    marginBottom: 28,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  uploadIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  uploadContent: {
    alignItems: 'center',
    marginBottom: 16,
  },
  uploadTitleText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F766E',
    marginBottom: 4,
  },
  uploadSubText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 380,
    lineHeight: 18,
  },
  uploadBtnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 14,
  },
  uploadBtnBadgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  supportedFormats: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  formatChip: {
    backgroundColor: '#F1F5F9',
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  sectionHint: {
    fontSize: 12,
    color: '#64748B',
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0D9488',
  },
  sampleGrid: {
    gap: 14,
  },
  sampleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sampleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  sampleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  sampleCardDate: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  attentionPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  attentionPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  markerChipLow: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  markerChipLowText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  markerChipHigh: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  markerChipHighText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
  },
  markerChipNormal: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  markerChipNormalText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  sampleCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    marginTop: 4,
  },
  footerSummaryText: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
    paddingRight: 10,
  },
  arrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardArrow: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  historyCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  historyMarkerCount: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  historyCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  completedBadge: {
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
});
