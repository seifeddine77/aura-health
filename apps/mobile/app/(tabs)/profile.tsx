import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Switch,
  Platform,
  Modal,
  Share,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter, useFocusEffect } from 'expo-router';
import { useProfileStore, HealthProfile } from '../../src/store/profileStore';
import { useAuthStore } from '../../src/store/authStore';
import { changeLanguage, SupportedLocale } from '../../src/i18n';
import { apiClient } from '../../src/services/apiClient';
import { getBiometricAvailability, promptBiometricVerification } from '../../src/services/biometricAuth';
import { useScreenPrivacy } from '../../src/hooks/useScreenPrivacy';
import AuraIcon from '../../src/components/AuraIcon';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  useScreenPrivacy();
  const router = useRouter();
  const { profile, fetchProfile, saveProfile, isLoading } = useProfileStore();
  const { email, fullName, isAuthenticated, logout, setPremiumStatus } = useAuthStore();

  const [firstName, setFirstName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [sex, setSex] = useState<'female' | 'male' | 'other'>('female');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [pregnant, setPregnant] = useState(false);
  const [conditions, setConditions] = useState('');
  const [allergies, setAllergies] = useState('');
  const [medications, setMedications] = useState('');
  const [goals, setGoals] = useState('');

  const [quotas, setQuotas] = useState<any>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavedFeedback, setIsSavedFeedback] = useState(false);

  // Cross-platform Delete Confirmation Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Account Password & Biometrics
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [biometricsSupported, setBiometricsSupported] = useState(false);

  const loadQuotasAndProfile = useCallback(async () => {
    if (!isAuthenticated) return;
    fetchProfile();
    try {
      const q = await apiClient.getQuotas();
      setQuotas(q);
      setPremiumStatus(Boolean(q?.is_premium));
    } catch (err: any) {
      if (err?.status === 401) {
        logout();
        router.replace('/(auth)/login');
      } else {
        setToast({ type: 'error', text: err?.message || 'Unable to load subscription quotas.' });
      }
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadQuotasAndProfile();
      getBiometricAvailability()
        .then((res) => setBiometricsSupported(res.supported && res.enrolled))
        .catch(() => {});
    }, [loadQuotasAndProfile])
  );

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || (fullName ? fullName.split(' ')[0] : ''));
      setBirthDate(profile.birth_date || '');
      setSex(profile.sex || 'female');
      setHeight(profile.height_cm ? String(profile.height_cm) : '');
      setWeight(profile.weight_kg ? String(profile.weight_kg) : '');
      setPregnant(Boolean(profile.pregnant));
      setConditions(profile.conditions ? profile.conditions.join(', ') : '');
      setAllergies(profile.allergies ? profile.allergies.join(', ') : '');
      setMedications(
        profile.medications ? profile.medications.map((m) => m.name).join(', ') : ''
      );
      setGoals(profile.goals ? profile.goals.join(', ') : '');
    } else {
      setFirstName(fullName ? fullName.split(' ')[0] : '');
      setBirthDate('');
      setHeight('');
      setWeight('');
    }
  }, [profile, fullName]);

  // Compute BMI dynamically
  const numHeight = parseFloat(height);
  const numWeight = parseFloat(weight);
  let bmiText = '--';
  let bmiColor = '#059669';
  if (numHeight > 0 && numWeight > 0) {
    const hMeters = numHeight / 100;
    const bmiVal = numWeight / (hMeters * hMeters);
    bmiText = bmiVal.toFixed(1);
    if (bmiVal < 18.5 || (bmiVal >= 25 && bmiVal <= 29.9)) {
      bmiColor = '#D97706';
    } else if (bmiVal > 29.9) {
      bmiColor = '#DC2626';
    }
  }

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSave = async () => {
    const cleanDob = birthDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      showToast('error', 'Please enter a valid Date of Birth (YYYY-MM-DD) before saving.');
      return;
    }

    const profilePayload: HealthProfile = {
      first_name: firstName.trim() || undefined,
      birth_date: cleanDob,
      sex,
      height_cm: height ? parseFloat(height) : undefined,
      weight_kg: weight ? parseFloat(weight) : undefined,
      pregnant,
      conditions: conditions ? conditions.split(',').map((s) => s.trim()).filter(Boolean) : [],
      allergies: allergies ? allergies.split(',').map((s) => s.trim()).filter(Boolean) : [],
      medications: medications
        ? medications.split(',').map((m) => ({ name: m.trim() })).filter((m) => m.name)
        : [],
      // Preserve saved TCM constitution & scores cleanly
      lifestyle: profile?.lifestyle || {},
      goals: goals ? goals.split(',').map((g) => g.trim()).filter(Boolean) : [],
    };

    const success = await saveProfile(profilePayload);
    if (success) {
      setIsSavedFeedback(true);
      setTimeout(() => setIsSavedFeedback(false), 3000);
      showToast('success', t('profile.savedSuccess'));
    } else {
      const storeErr = useProfileStore.getState().error;
      showToast('error', storeErr || 'Could not sync profile right now. Check fields and retry.');
    }
  };

  const handleExportGDPR = async () => {
    try {
      const data = await apiClient.exportData();
      const jsonStr = JSON.stringify(data, null, 2);
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `aurahealth_gdpr_export_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('success', 'GDPR JSON health bundle downloaded cleanly.');
      } else {
        await Share.share({ message: jsonStr });
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to generate GDPR data bundle.');
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await apiClient.deleteAccount();
      setDeletingAccount(false);
      setShowDeleteModal(false);
      logout();
      router.replace('/(auth)/login');
    } catch (err: any) {
      setDeletingAccount(false);
      setShowDeleteModal(false);
      showToast('error', err?.message || 'Unable to complete account deletion. Check connection.');
    }
  };

  const handleSignOut = () => {
    logout();
    router.replace('/(auth)/login');
  };

  const savedConstitution = profile?.lifestyle?.tcm_constitution;
  const displayEmail = email || 'Not signed in';

  return (
    <SafeAreaView style={styles.safeContainer}>
      {toast && (
        <View
          style={{
            position: 'absolute',
            top: 12,
            left: 20,
            right: 20,
            zIndex: 100,
            maxWidth: 920,
            alignSelf: 'center',
          }}
        >
          <View
            style={[
              styles.toastBanner,
              toast.type === 'error' ? styles.toastError : styles.toastSuccess,
              { shadowColor: '#0F172A', shadowOpacity: 0.12, shadowRadius: 12, elevation: 6 },
            ]}
          >
            <AuraIcon
              name={toast.type === 'error' ? 'alert-triangle' : 'check-circle'}
              size={15}
              color={toast.type === 'error' ? '#DC2626' : '#15803D'}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.toastText,
                toast.type === 'error' && { color: '#B91C1C' },
              ]}
            >
              {toast.text}
            </Text>
          </View>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* User Hero Header Card */}
        <View style={styles.userHeroCard}>
          <View style={styles.userHeroTop}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitials}>
                {firstName ? firstName.substring(0, 2).toUpperCase() : 'AU'}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{firstName || fullName || t('profile.guestName')}</Text>
                <View style={styles.verifiedBadge}>
                  <AuraIcon name="shield-check" size={11} color="#15803D" strokeWidth={2.5} />
                  <Text style={styles.verifiedBadgeText}>
                    {isAuthenticated ? t('profileExtra.activeSession') : t('profileExtra.preview')}
                  </Text>
                </View>
              </View>
              <Text style={styles.userEmail}>{displayEmail}</Text>
              <Text style={styles.userTier}>
                {quotas?.is_premium ? t('profileExtra.premiumMember') : t('profileExtra.freeMember')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.signOutPill}
              onPress={handleSignOut}
              activeOpacity={0.8}
            >
              <AuraIcon name="log-out" size={14} color="#475569" strokeWidth={2.2} />
              <Text style={styles.signOutPillText}>{t('profileExtra.signOut')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsStrip}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>{t('profile.sex')}</Text>
              <Text style={styles.statValue}>
                {sex === 'female' ? t('profile.female') : sex === 'male' ? t('profile.male') : t('profile.other')}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>{t('profileExtra.heightStat')}</Text>
              <Text style={styles.statValue}>{height || '--'} cm</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>{t('profileExtra.weightStat')}</Text>
              <Text style={styles.statValue}>{weight || '--'} kg</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>{t('profileExtra.bmiStat')}</Text>
              <Text style={[styles.statValue, { color: bmiColor }]}>{bmiText}</Text>
            </View>
          </View>
        </View>

        {/* Live Subscription & Quotas Card */}
        <View style={styles.quotaCard}>
          <View style={styles.quotaHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AuraIcon name="sparkles" size={17} color="#0D9488" strokeWidth={2.2} />
              <Text style={styles.cardHeading}>{t('profileExtra.planQuotas')}</Text>
            </View>
            <View style={[styles.tierBadge, quotas?.is_premium && styles.tierBadgePremium]}>
              <Text style={[styles.tierBadgeText, quotas?.is_premium && styles.tierBadgeTextPremium]}>
                {quotas?.is_premium ? t('profile.premiumTierBadge') : t('profile.freeTierBadge')}
              </Text>
            </View>
          </View>

          <View style={styles.quotaMetricsRow}>
            <Text style={styles.quotaMetricText}>
              {t('profileExtra.dailyConsults')}:{' '}
              {quotas?.is_premium
                ? t('home.unlimited')
                : `${quotas?.messages_remaining_today ?? 5} / ${quotas?.messages_limit_today ?? 5} ${t('profileExtra.remaining')}`}
            </Text>
            <Text style={styles.quotaMetricText}>
              {t('profileExtra.monthlyScans')}:{' '}
              {quotas?.is_premium
                ? t('home.unlimited')
                : `${quotas?.reports_remaining_this_month ?? 1} / ${quotas?.reports_limit_this_month ?? 1} ${t('profileExtra.remaining')}`}
            </Text>
          </View>

          {!quotas?.is_premium && (
            <TouchableOpacity
              style={styles.upgradeBannerBtn}
              onPress={() => router.push('/paywall')}
              activeOpacity={0.85}
            >
              <Text style={styles.upgradeBannerText}>{t('profileExtra.upgradeCta')}</Text>
              <AuraIcon name="arrow-right" size={15} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          )}
        </View>

        {/* Saved TCM Constitution Card */}
        <TouchableOpacity
          style={styles.constitutionCard}
          onPress={() => router.push('/tools/constitution')}
          activeOpacity={0.8}
        >
          <View style={styles.constitutionIcon}>
            <AuraIcon name="compass" size={20} color="#D97706" strokeWidth={2.2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.constitutionLabel}>{t('profileExtra.savedConstitution')}</Text>
            <Text style={styles.constitutionValue}>
              {savedConstitution || t('profileExtra.quizPrompt')}
            </Text>
          </View>
          <AuraIcon name="chevron-right" size={18} color="#94A3B8" strokeWidth={2} />
        </TouchableOpacity>

        {/* Biometric Foundations */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="activity" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>{t('profileExtra.biometricTitle')}</Text>
          </View>
          <Text style={styles.cardSubheading}>{t('profileExtra.biometricSub')}</Text>

          <View style={styles.formRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.fieldLabel}>{t('profile.firstName')}</Text>
              <TextInput
                style={styles.textInput}
                placeholder={t('profile.firstNamePlaceholder')}
                value={firstName}
                onChangeText={setFirstName}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.fieldLabel}>{t('profile.birthDate')}</Text>
              <TextInput
                style={styles.textInput}
                placeholder={t('profile.birthDatePlaceholder')}
                value={birthDate}
                onChangeText={setBirthDate}
              />
            </View>
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>{t('profile.sex')}</Text>
          <View style={styles.segmentedRow}>
            {(['female', 'male', 'other'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.segmentBtn, sex === s && styles.segmentBtnActive]}
                onPress={() => setSex(s)}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentBtnText, sex === s && styles.segmentBtnTextActive]}>
                  {s === 'female' ? t('profile.female') : s === 'male' ? t('profile.male') : t('profile.other')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.formRow, { marginTop: 14 }]}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.fieldLabel}>{t('profile.height')}</Text>
              <TextInput
                style={styles.textInput}
                placeholder="168"
                keyboardType="numeric"
                value={height}
                onChangeText={setHeight}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.fieldLabel}>{t('profile.weight')}</Text>
              <TextInput
                style={styles.textInput}
                placeholder="62.5"
                keyboardType="numeric"
                value={weight}
                onChangeText={setWeight}
              />
            </View>
          </View>

          {sex === 'female' && (
            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.switchLabel}>{t('profile.pregnant')}</Text>
              </View>
              <Switch
                value={pregnant}
                onValueChange={setPregnant}
                trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
              />
            </View>
          )}
        </View>

        {/* Integrative Clinical Context */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="leaf" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>{t('profileExtra.clinicalTitle')}</Text>
          </View>
          <Text style={styles.cardSubheading}>{t('profileExtra.clinicalSub')}</Text>

          <Text style={styles.fieldLabel}>{t('profile.conditions')}</Text>
          <TextInput
            style={styles.textInput}
            placeholder={t('profile.conditionsPlaceholder')}
            value={conditions}
            onChangeText={setConditions}
          />

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>{t('profile.allergies')}</Text>
          <TextInput
            style={styles.textInput}
            placeholder={t('profile.allergiesPlaceholder')}
            value={allergies}
            onChangeText={setAllergies}
          />

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>{t('profile.medications')}</Text>
          <TextInput
            style={styles.textInput}
            placeholder={t('profile.medicationsPlaceholder')}
            value={medications}
            onChangeText={setMedications}
          />

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>{t('profile.goals')}</Text>
          <TextInput
            style={styles.textInput}
            placeholder={t('profile.goalsPlaceholder')}
            value={goals}
            onChangeText={setGoals}
          />
        </View>

        {/* Language & Localization */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="shield-check" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>{t('profile.securitySection')}</Text>
          </View>
          <TextInput
            style={[styles.privacyActionBtn, { backgroundColor: '#F8FAFC', marginBottom: 8 }]}
            placeholder={t('profile.currentPassword')}
            placeholderTextColor="#94A3B8"
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <TextInput
            style={[styles.privacyActionBtn, { backgroundColor: '#F8FAFC', marginBottom: 10 }]}
            placeholder={t('profile.newPassword')}
            placeholderTextColor="#94A3B8"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <TouchableOpacity
            style={styles.privacyActionBtn}
            disabled={changingPassword}
            onPress={async () => {
              if (!currentPassword || newPassword.length < 6) {
                showToast('error', t('profile.passwordInvalidErr'));
                return;
              }
              setChangingPassword(true);
              try {
                const res = await apiClient.changePassword(currentPassword, newPassword);
                setCurrentPassword('');
                setNewPassword('');
                showToast('success', res.message || t('profile.passwordUpdatedMsg'));
              } catch (err: any) {
                showToast('error', err?.message || t('profile.passwordUpdateErr'));
              } finally {
                setChangingPassword(false);
              }
            }}
            activeOpacity={0.75}
          >
            <AuraIcon name="lock" size={15} color="#0D9488" strokeWidth={2} />
            <Text style={styles.privacyActionText}>{t('profile.updatePasswordBtn')}</Text>
          </TouchableOpacity>
          {biometricsSupported && (
            <TouchableOpacity
              style={[styles.privacyActionBtn, { marginTop: 4 }]}
              onPress={async () => {
                const ok = await promptBiometricVerification();
                showToast(ok ? 'success' : 'error', ok ? t('profile.biometricOk') : t('profile.biometricCancelled'));
              }}
              activeOpacity={0.75}
            >
              <AuraIcon name="shield-check" size={15} color="#0D9488" strokeWidth={2} />
              <Text style={styles.privacyActionText}>{t('profile.biometricVerifyBtn')}</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="globe" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>{t('profile.languageSection')}</Text>
          </View>
          <View style={[styles.langRow, { marginTop: 10 }]}>
            {(['en', 'fr', 'ar'] as SupportedLocale[]).map((l) => (
              <TouchableOpacity
                key={l}
                style={[styles.langChoice, i18n.language === l && styles.langChoiceActive]}
                onPress={async () => {
                  await changeLanguage(l);
                  showToast('success', t('profile.langUpdated'));
                  if (isAuthenticated) {
                    apiClient.updateAccount({ locale: l }).catch(() => {});
                  }
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.langChoiceText, i18n.language === l && styles.langChoiceTextActive]}
                >
                  {l === 'en' ? 'English' : l === 'fr' ? 'Français' : 'العربية'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveButton, isSavedFeedback && styles.saveButtonSaved]}
          onPress={handleSave}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          <AuraIcon
            name={isSavedFeedback ? 'check' : 'sparkles'}
            size={16}
            color="#FFFFFF"
            strokeWidth={2.5}
          />
          <Text style={styles.saveButtonText}>
            {isLoading
              ? t('profile.savingBtn')
              : isSavedFeedback
              ? t('profile.savedBtn')
              : t('profile.saveBtn')}
          </Text>
        </TouchableOpacity>

        {/* Privacy & GDPR Rights */}
        <View style={[styles.card, { marginTop: 8 }]}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="lock" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>{t('profile.privacySection')}</Text>
          </View>
          <Text style={styles.cardSubheading}>{t('profile.privacySub')}</Text>

          <TouchableOpacity
            style={styles.privacyActionBtn}
            onPress={handleExportGDPR}
            activeOpacity={0.75}
          >
            <AuraIcon name="download" size={15} color="#334155" strokeWidth={2} />
            <Text style={styles.privacyActionText}>{t('profile.exportBtn')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.privacyActionBtn, styles.deleteAccountBtn]}
            onPress={() => setShowDeleteModal(true)}
            activeOpacity={0.75}
          >
            <AuraIcon name="trash" size={15} color="#B91C1C" strokeWidth={2} />
            <Text style={styles.deleteAccountText}>{t('profile.eraseBtn')}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Cross-Platform Account Deletion Modal */}
      <Modal visible={showDeleteModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('profile.deleteModalTitle')}</Text>
            <Text style={styles.modalSub}>{t('profile.deleteModalBody')}</Text>
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteBtn}
                onPress={handleConfirmDeleteAccount}
                disabled={deletingAccount}
              >
                <Text style={styles.modalDeleteText}>
                  {deletingAccount ? t('common.loading') : t('profile.eraseConfirm')}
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
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
  },
  toastSuccess: { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0' },
  toastError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  toastText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#15803D' },
  userHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  userHeroTop: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  userName: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedBadgeText: { fontSize: 10, fontWeight: '700', color: '#15803D' },
  userEmail: { fontSize: 13, color: '#64748B', marginTop: 2 },
  userTier: { fontSize: 12, fontWeight: '600', color: '#0D9488', marginTop: 3 },
  signOutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  signOutPillText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statBox: { alignItems: 'center' },
  statLabel: { fontSize: 11, color: '#64748B', fontWeight: '600', marginBottom: 2 },
  statValue: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  statDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },
  quotaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quotaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tierBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tierBadgePremium: { backgroundColor: '#DCFCE7' },
  tierBadgeText: { fontSize: 10, fontWeight: '800', color: '#475569' },
  tierBadgeTextPremium: { color: '#15803D' },
  quotaMetricsRow: { gap: 4, marginBottom: 12 },
  quotaMetricText: { fontSize: 13, color: '#334155', fontWeight: '600' },
  upgradeBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    paddingVertical: 11,
    borderRadius: 12,
  },
  upgradeBannerText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  constitutionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 16,
  },
  constitutionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  constitutionLabel: { fontSize: 10, fontWeight: '800', color: '#B45309', letterSpacing: 0.4 },
  constitutionValue: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  cardHeading: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  cardSubheading: { fontSize: 13, color: '#64748B', lineHeight: 18, marginBottom: 16 },
  formRow: { flexDirection: 'row' },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  segmentedRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  segmentBtnActive: { backgroundColor: '#F0FDFA', borderColor: '#0D9488' },
  segmentBtnText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  segmentBtnTextActive: { color: '#0F766E', fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  switchLabel: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  switchSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  langRow: { flexDirection: 'row', gap: 8 },
  langChoice: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  langChoiceActive: { backgroundColor: '#0D9488', borderColor: '#0D9488' },
  langChoiceText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  langChoiceTextActive: { color: '#FFFFFF', fontWeight: '700' },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 6,
    marginBottom: 16,
  },
  saveButtonSaved: { backgroundColor: '#059669' },
  saveButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  privacyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 10,
    backgroundColor: '#F8FAFC',
  },
  privacyActionText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  deleteAccountBtn: { borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  deleteAccountText: { color: '#B91C1C', fontWeight: '700', fontSize: 13 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  modalSub: { fontSize: 13, color: '#64748B', lineHeight: 19, marginBottom: 18 },
  modalBtnRow: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  modalDeleteBtn: {
    flex: 1.3,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  modalDeleteText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
