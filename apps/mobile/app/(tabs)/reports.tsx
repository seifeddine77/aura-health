import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { apiClient } from '../../src/services/apiClient';
import { useAuthStore } from '../../src/store/authStore';
import AuraIcon from '../../src/components/AuraIcon';

interface ReportItem {
  id: string;
  report_date: string;
  status: string;
  raw_extraction?: Record<string, any>;
  results: Array<{ marker_name: string; value: number; unit: string; status: string }>;
}

interface ManualMarkerDraft {
  marker_name: string;
  value: string;
  unit: string;
}

export default function ReportsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const [userReports, setUserReports] = useState<ReportItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{ type: 'info' | 'error'; text: string } | null>(
    null
  );

  // Manual Entry Modal
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualMode, setManualMode] = useState<'paste' | 'fields'>('paste');
  const [panelName, setPanelName] = useState('');
  const [rawPasteText, setRawPasteText] = useState('');
  const [markerRows, setMarkerRows] = useState<ManualMarkerDraft[]>([
    { marker_name: '', value: '', unit: '' },
  ]);
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualQuotaHit, setManualQuotaHit] = useState(false);

  // Delete Confirmation Modal (cross-platform Web-safe)
  const [deleteTarget, setDeleteTarget] = useState<ReportItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadReports = useCallback(async () => {
    if (!isAuthenticated) {
      setUserReports([]);
      return;
    }
    setLoadingList(true);
    try {
      const data = await apiClient.getReports();
      setUserReports(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setUserReports([]);
      setBannerMessage({
        type: 'error',
        text: err?.message || 'Unable to load your saved lab panels.',
      });
    } finally {
      setLoadingList(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  const uploadSelectedAsset = async (
    fileOrAsset: any,
    fallbackName: string,
    mimeType: string = 'application/pdf'
  ) => {
    setIsUploading(true);
    setBannerMessage({
      type: 'info',
      text: `Extracting biomarkers from ${fallbackName}...`,
    });
    try {
      const formData = new FormData();
      if (Platform.OS === 'web') {
        formData.append('file', fileOrAsset);
      } else {
        formData.append('file', {
          uri: fileOrAsset.uri,
          name: fileOrAsset.name || fallbackName,
          type: fileOrAsset.mimeType || mimeType,
        } as any);
      }
      const result = await apiClient.uploadReport(formData);
      setIsUploading(false);
      setBannerMessage(null);
      if (result && result.id) {
        await loadReports();
        router.push(`/reports/${result.id}`);
      }
    } catch (err: any) {
      setIsUploading(false);
      setBannerMessage({
        type: 'error',
        text: err?.message || 'Unable to parse file. Try "Log Manually / Paste Text" below.',
      });
    }
  };

  const handleUploadNewReport = async () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.pdf,.txt,.csv,image/png,image/jpeg,image/webp';
      input.onchange = async (e: any) => {
        const file = e.target?.files?.[0];
        if (!file) return;
        await uploadSelectedAsset(file, file.name, file.type);
      };
      input.click();
      return;
    }

    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain', 'text/csv', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!picked.canceled && picked.assets?.[0]) {
        const asset = picked.assets[0];
        await uploadSelectedAsset(asset, asset.name || 'lab_report.pdf', asset.mimeType || 'application/pdf');
      }
    } catch (err: any) {
      setBannerMessage({
        type: 'error',
        text: err?.message || 'Document picker failed. Please try logging manually.',
      });
    }
  };

  const handlePickPhotoReport = async () => {
    if (Platform.OS === 'web') {
      handleUploadNewReport();
      return;
    }
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setBannerMessage({
          type: 'error',
          text: 'Photo library permission is needed to attach lab report photos.',
        });
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.9,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        await uploadSelectedAsset(
          { uri: asset.uri, name: asset.fileName || 'lab_scan.jpg', mimeType: asset.mimeType || 'image/jpeg' },
          asset.fileName || 'lab_scan.jpg',
          asset.mimeType || 'image/jpeg'
        );
      }
    } catch (err: any) {
      setBannerMessage({
        type: 'error',
        text: err?.message || 'Unable to select image.',
      });
    }
  };

  const handleManualSubmit = async () => {
    setManualError(null);
    setManualQuotaHit(false);
    setSubmittingManual(true);
    try {
      let payload: any = { panel_name: panelName.trim() || 'Manual Lab Entry' };
      if (manualMode === 'paste') {
        if (!rawPasteText.trim()) {
          setManualError('Paste your laboratory biomarker values or switch to Structured Fields.');
          setSubmittingManual(false);
          return;
        }
        payload.raw_text = rawPasteText;
      } else {
        const parsed = markerRows
          .filter((r) => r.marker_name.trim() && !isNaN(parseFloat(r.value)))
          .map((r) => ({
            marker_name: r.marker_name.trim(),
            value: parseFloat(r.value),
            unit: r.unit.trim() || undefined,
          }));
        if (parsed.length === 0) {
          setManualError('Enter at least one valid numeric biomarker value.');
          setSubmittingManual(false);
          return;
        }
        payload.markers = parsed;
      }

      const created = await apiClient.createManualReport(payload);
      setSubmittingManual(false);
      setShowManualModal(false);
      setRawPasteText('');
      await loadReports();
      if (created?.id) {
        router.push(`/reports/${created.id}`);
      }
    } catch (err: any) {
      setSubmittingManual(false);
      if (err?.status === 429) {
        setManualQuotaHit(true);
      }
      setManualError(err?.message || 'Failed to save manual biomarker panel.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.deleteReport(deleteTarget.id);
      setUserReports((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    } catch {
      setBannerMessage({ type: 'error', text: 'Could not delete report right now.' });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.badgePill}>
            <AuraIcon name="sparkles" size={13} color="#0369A1" strokeWidth={2.2} />
            <Text style={styles.badgePillText}>{t('reports.heroBadge')}</Text>
          </View>
          <Text style={styles.heroTitle}>{t('reports.heroTitle')}</Text>
          <Text style={styles.heroSubtitle}>
            {t('reports.subtitle')}
          </Text>

          <View style={styles.securityRow}>
            <View style={styles.securityItem}>
              <AuraIcon name="shield-check" size={14} color="#0D9488" strokeWidth={2} />
              <Text style={styles.securityText}>{t('reports.hipaaBadge')}</Text>
            </View>
            <Text style={styles.securityDivider}>•</Text>
            <View style={styles.securityItem}>
              <AuraIcon name="lock" size={13} color="#0D9488" strokeWidth={2} />
              <Text style={styles.securityText}>{t('reports.aesBadge')}</Text>
            </View>
          </View>
        </View>

        {bannerMessage && (
          <View
            style={[
              styles.toastBanner,
              bannerMessage.type === 'error' ? styles.toastError : styles.toastInfo,
            ]}
          >
            <AuraIcon
              name={bannerMessage.type === 'error' ? 'alert-triangle' : 'info'}
              size={15}
              color={bannerMessage.type === 'error' ? '#DC2626' : '#0F766E'}
              strokeWidth={2}
            />
            <Text
              style={[
                styles.toastText,
                bannerMessage.type === 'error' && { color: '#B91C1C' },
              ]}
            >
              {bannerMessage.text}
            </Text>
          </View>
        )}

        {/* Dual Action Input Area: Upload File OR Manual Entry */}
        <View style={styles.uploadCard}>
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
                <AuraIcon name="upload-cloud" size={30} color="#0D9488" strokeWidth={2} />
              )}
            </View>
            <Text style={styles.uploadTitleText}>
              {isUploading ? t('reports.extracting') : t('reports.uploadCardTitle')}
            </Text>
            <Text style={styles.uploadSubText}>{t('reports.uploadCardSub')}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={styles.uploadBtnBadge}>
                <AuraIcon name="plus" size={14} color="#FFFFFF" strokeWidth={2.5} />
                <Text style={styles.uploadBtnBadgeText}>
                  {isUploading ? t('common.loading') : t('reports.chooseFile')}
                </Text>
              </View>
              {Platform.OS !== 'web' && (
                <TouchableOpacity
                  style={[styles.uploadBtnBadge, { backgroundColor: '#0F172A' }]}
                  onPress={handlePickPhotoReport}
                  disabled={isUploading}
                >
                  <AuraIcon name="upload-cloud" size={14} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.uploadBtnBadgeText}>{t('reports.capturePhoto')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableOpacity>

          <View style={styles.manualActionBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.manualActionTitle}>{t('reports.noPdfHandy')}</Text>
              <Text style={styles.manualActionSub}>{t('reports.noPdfSub')}</Text>
            </View>
            <TouchableOpacity
              style={styles.manualOpenBtn}
              onPress={() => {
                setManualError(null);
                setShowManualModal(true);
              }}
              activeOpacity={0.8}
            >
              <AuraIcon name="edit" size={14} color="#0F766E" strokeWidth={2.2} />
              <Text style={styles.manualOpenBtnText}>{t('reports.logManually')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* User's Real Analyzed Lab Reports */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>{t('reports.yourPanels')}</Text>
          <Text style={styles.sectionCount}>
            {loadingList ? t('common.loading') : `${userReports.length} ${t('reports.savedSuffix')}`}
          </Text>
        </View>

        {userReports.length === 0 ? (
          <View style={styles.emptyUserReports}>
            <AuraIcon name="file-text" size={20} color="#94A3B8" strokeWidth={2} />
            <Text style={styles.emptyUserReportsText}>{t('reports.emptyPanels')}</Text>
          </View>
        ) : (
          userReports.map((item) => {
            const attentionCount = (item.results || []).filter(
              (r) => r.status === 'low' || r.status === 'high'
            ).length;
            return (
              <View key={item.id} style={styles.historyCard}>
                <TouchableOpacity
                  style={styles.historyMainClick}
                  onPress={() => router.push(`/reports/${item.id}`)}
                  activeOpacity={0.75}
                >
                  <View style={styles.historyIconCircle}>
                    <AuraIcon name="file-text" size={18} color="#0D9488" strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyTitle}>
                      {item.raw_extraction?.lab_name ||
                        item.raw_extraction?.panel_name ||
                        `Lab Panel (${item.report_date})`}
                    </Text>
                    <Text style={styles.historyMarkerCount}>
                      {item.report_date} • {item.results ? `${item.results.length} Biomarkers` : 'Analyzed'}
                      {attentionCount > 0 ? ` • ${attentionCount} Flagged` : ' • Balanced'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={styles.historyActions}>
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => setDeleteTarget(item)}
                    activeOpacity={0.7}
                  >
                    <AuraIcon name="trash" size={15} color="#DC2626" strokeWidth={2} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => router.push(`/reports/${item.id}`)}
                    activeOpacity={0.7}
                  >
                    <AuraIcon name="chevron-right" size={18} color="#94A3B8" strokeWidth={2} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Manual Lab Entry Modal */}
      <Modal visible={showManualModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AuraIcon name="sliders" size={18} color="#0D9488" strokeWidth={2.2} />
                <Text style={styles.modalTitle}>{t('reportExtra.manualModalTitle')}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowManualModal(false)} activeOpacity={0.7}>
                <AuraIcon name="x" size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.modeTabs}>
              <TouchableOpacity
                style={[styles.modeTab, manualMode === 'paste' && styles.modeTabActive]}
                onPress={() => setManualMode('paste')}
              >
                <Text style={[styles.modeTabText, manualMode === 'paste' && styles.modeTabTextActive]}>
                  {t('reportExtra.pasteTab')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTab, manualMode === 'fields' && styles.modeTabActive]}
                onPress={() => setManualMode('fields')}
              >
                <Text style={[styles.modeTabText, manualMode === 'fields' && styles.modeTabTextActive]}>
                  {t('reportExtra.fieldsTab')}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 370 }}>
              <Text style={styles.fieldLabel}>{t('reportExtra.panelTitleLabel')}</Text>
              <TextInput
                style={styles.modalInput}
                value={panelName}
                onChangeText={setPanelName}
                placeholder={t('reports.panelPlaceholder')}
              />

              {manualMode === 'paste' ? (
                <>
                  <View style={styles.pasteTopRow}>
                    <Text style={styles.fieldLabel}>{t('reports.pasteLabel')}</Text>
                  </View>
                  <TextInput
                    style={[styles.modalInput, { minHeight: 120, textAlignVertical: 'top' }]}
                    multiline
                    value={rawPasteText}
                    onChangeText={setRawPasteText}
                    placeholder={t('reports.pastePlaceholder')}
                  />
                </>
              ) : (
                <View style={{ marginTop: 10, gap: 10 }}>
                  {markerRows.map((row, idx) => (
                    <View key={idx} style={styles.markerEditRow}>
                      <TextInput
                        style={[styles.modalInput, { flex: 1.6 }]}
                        placeholder={t('reports.markerNamePlaceholder')}
                        value={row.marker_name}
                        onChangeText={(val) => {
                          const next = [...markerRows];
                          next[idx].marker_name = val;
                          setMarkerRows(next);
                        }}
                      />
                      <TextInput
                        style={[styles.modalInput, { flex: 0.9 }]}
                        placeholder="Value"
                        keyboardType="numeric"
                        value={row.value}
                        onChangeText={(val) => {
                          const next = [...markerRows];
                          next[idx].value = val;
                          setMarkerRows(next);
                        }}
                      />
                      <TextInput
                        style={[styles.modalInput, { flex: 0.9 }]}
                        placeholder="Unit"
                        value={row.unit}
                        onChangeText={(val) => {
                          const next = [...markerRows];
                          next[idx].unit = val;
                          setMarkerRows(next);
                        }}
                      />
                    </View>
                  ))}
                  <TouchableOpacity
                    style={styles.addRowBtn}
                    onPress={() =>
                      setMarkerRows([...markerRows, { marker_name: '', value: '', unit: '' }])
                    }
                  >
                    <AuraIcon name="plus" size={14} color="#0D9488" strokeWidth={2.2} />
                    <Text style={styles.addRowBtnText}>{t('reportExtra.addAnotherMarker')}</Text>
                  </TouchableOpacity>
                </View>
              )}

              {manualError && (
                <View style={styles.errorBox}>
                  <AuraIcon name="alert-triangle" size={14} color="#DC2626" strokeWidth={2} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.errorBoxText}>{manualError}</Text>
                    {manualQuotaHit && (
                      <TouchableOpacity
                        style={{ marginTop: 6 }}
                        onPress={() => {
                          setShowManualModal(false);
                          router.push('/paywall');
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#0D9488' }}>
                          Upgrade to AuraHealth Premium for Unlimited Labs
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowManualModal(false)}
              >
                <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleManualSubmit}
                disabled={submittingManual}
              >
                {submittingManual ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveText}>{t('reportExtra.analyzeBtn')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Cross-Platform Delete Confirmation Modal */}
      <Modal visible={Boolean(deleteTarget)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxWidth: 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('reports.deleteModalTitle')}</Text>
              <TouchableOpacity onPress={() => setDeleteTarget(null)}>
                <AuraIcon name="x" size={18} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>{t('reports.deleteModalBody')}</Text>
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDeleteTarget(null)}
              >
                <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: '#DC2626' }]}
                onPress={handleConfirmDelete}
                disabled={deleting}
              >
                <Text style={styles.modalSaveText}>
                  {deleting ? 'Deleting...' : 'Delete Permanently'}
                </Text>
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
    paddingTop: Platform.OS === 'web' ? 24 : 12,
    paddingBottom: 40,
    maxWidth: 960,
    alignSelf: 'center',
    width: '100%',
  },
  heroSection: { marginBottom: 18 },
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
  badgePillText: { fontSize: 11, fontWeight: '800', color: '#0369A1', letterSpacing: 0.5 },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  heroSubtitle: { fontSize: 14, color: '#64748B', lineHeight: 22, marginBottom: 10 },
  securityRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  securityItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  securityText: { fontSize: 12, color: '#0D9488', fontWeight: '600' },
  securityDivider: { color: '#CBD5E1', fontSize: 12 },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
  },
  toastInfo: { backgroundColor: '#F0FDFA', borderColor: '#99F6E4' },
  toastError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  toastText: { flex: 1, fontSize: 12, fontWeight: '600', color: '#0F766E' },
  uploadCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  uploadDropzone: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#99F6E4',
    borderStyle: 'dashed',
    backgroundColor: '#F8FAFC',
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
  },
  uploadIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  uploadTitleText: { fontSize: 16, fontWeight: '700', color: '#0F766E', marginBottom: 4 },
  uploadSubText: { fontSize: 12, color: '#64748B', textAlign: 'center', marginBottom: 12 },
  uploadBtnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D9488',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
  },
  uploadBtnBadgeText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  manualActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  manualActionTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  manualActionSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  manualOpenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  manualOpenBtnText: { fontSize: 12, fontWeight: '700', color: '#0F766E' },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  sectionHeading: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  sectionHint: { fontSize: 12, color: '#64748B' },
  sectionCount: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
  emptyUserReports: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyUserReportsText: { flex: 1, fontSize: 12, color: '#64748B', lineHeight: 18 },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  historyMainClick: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  historyMarkerCount: { fontSize: 12, color: '#64748B', marginTop: 2 },
  historyActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleGrid: { gap: 14 },
  sampleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sampleCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  sampleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleCardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  sampleCardDate: { fontSize: 12, color: '#64748B', marginTop: 1 },
  attentionPill: { backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  attentionPillText: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  markerChipLow: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  markerChipLowText: { fontSize: 12, fontWeight: '700', color: '#B45309' },
  markerChipHigh: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  markerChipHighText: { fontSize: 12, fontWeight: '700', color: '#B91C1C' },
  markerChipNormal: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  markerChipNormalText: { fontSize: 12, fontWeight: '700', color: '#15803D' },
  sampleCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  footerSummaryText: { flex: 1, fontSize: 12, color: '#64748B', paddingRight: 10 },
  arrowRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardArrow: { fontSize: 13, fontWeight: '700', color: '#0D9488' },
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
    maxWidth: 520,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 13, color: '#64748B', lineHeight: 19, marginBottom: 16 },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 4,
    marginBottom: 14,
  },
  modeTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  modeTabActive: { backgroundColor: '#FFFFFF' },
  modeTabText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  modeTabTextActive: { color: '#0F172A', fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 5 },
  pasteTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  fillSampleLink: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
  },
  markerEditRow: { flexDirection: 'row', gap: 8 },
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  addRowBtnText: { fontSize: 12, fontWeight: '700', color: '#0D9488' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  errorBoxText: { flex: 1, fontSize: 12, color: '#B91C1C', fontWeight: '600' },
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
    backgroundColor: '#0D9488',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
