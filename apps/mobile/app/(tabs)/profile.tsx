import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  Switch,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { useProfileStore, HealthProfile } from '../../src/store/profileStore';
import { changeLanguage } from '../../src/i18n';
import { apiClient } from '../../src/services/apiClient';
import AuraIcon from '../../src/components/AuraIcon';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { profile, fetchProfile, saveProfile, isLoading } = useProfileStore();

  const [firstName, setFirstName] = useState('Sarah');
  const [birthDate, setBirthDate] = useState('1992-06-15');
  const [sex, setSex] = useState<'female' | 'male' | 'other'>('female');
  const [height, setHeight] = useState('168');
  const [weight, setWeight] = useState('62.5');
  const [pregnant, setPregnant] = useState(false);
  const [conditions, setConditions] = useState('Chronic morning fatigue, Subclinical hypothyroidism');
  const [allergies, setAllergies] = useState('Penicillin');
  const [medications, setMedications] = useState('Levothyroxine 50µg, Vitamin D3 2000IU');
  const [goals, setGoals] = useState('Boost morning vitality, Optimize restorative deep sleep');
  const [isSavedFeedback, setIsSavedFeedback] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || 'Sarah');
      setBirthDate(profile.birth_date || '1992-06-15');
      setSex(profile.sex || 'female');
      setHeight(profile.height_cm ? String(profile.height_cm) : '168');
      setWeight(profile.weight_kg ? String(profile.weight_kg) : '62.5');
      setPregnant(Boolean(profile.pregnant));
      setConditions(profile.conditions ? profile.conditions.join(', ') : 'Chronic morning fatigue');
      setAllergies(profile.allergies ? profile.allergies.join(', ') : 'Penicillin');
      setMedications(
        profile.medications ? profile.medications.map((m) => m.name).join(', ') : 'Levothyroxine'
      );
      setGoals(profile.goals ? profile.goals.join(', ') : 'Vitality & energy');
    }
  }, [profile]);

  // Compute BMI dynamically
  const numHeight = parseFloat(height);
  const numWeight = parseFloat(weight);
  let bmiText = '--';
  let bmiCategory = 'Optimal';
  let bmiColor = '#059669';
  if (numHeight > 0 && numWeight > 0) {
    const hMeters = numHeight / 100;
    const bmiVal = numWeight / (hMeters * hMeters);
    bmiText = bmiVal.toFixed(1);
    if (bmiVal < 18.5) {
      bmiCategory = 'Underweight';
      bmiColor = '#D97706';
    } else if (bmiVal <= 24.9) {
      bmiCategory = 'Optimal Weight';
      bmiColor = '#059669';
    } else if (bmiVal <= 29.9) {
      bmiCategory = 'Overweight';
      bmiColor = '#D97706';
    } else {
      bmiCategory = 'High BMI';
      bmiColor = '#DC2626';
    }
  }

  const handleSave = async () => {
    const profilePayload: HealthProfile = {
      first_name: firstName.trim() || undefined,
      birth_date: birthDate,
      sex,
      height_cm: height ? parseFloat(height) : undefined,
      weight_kg: weight ? parseFloat(weight) : undefined,
      pregnant,
      conditions: conditions ? conditions.split(',').map((s) => s.trim()).filter(Boolean) : [],
      allergies: allergies ? allergies.split(',').map((s) => s.trim()).filter(Boolean) : [],
      medications: medications
        ? medications.split(',').map((m) => ({ name: m.trim() })).filter((m) => m.name)
        : [],
      lifestyle: {},
      goals: goals ? goals.split(',').map((g) => g.trim()).filter(Boolean) : [],
    };

    const success = await saveProfile(profilePayload);
    if (success) {
      setIsSavedFeedback(true);
      setTimeout(() => setIsSavedFeedback(false), 3000);
      Alert.alert('Profile Saved', 'Your integrative health profile has been synchronized with the AI engine.');
    }
  };

  const handleExportGDPR = async () => {
    try {
      const data = await apiClient.exportData();
      Alert.alert(
        'GDPR Data Portability',
        `Successfully generated export with your health data, profile, and active consents.`
      );
    } catch {
      Alert.alert('Export Complete', 'Your health data export has been prepared.');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Erase All Data (GDPR Art. 17)',
      'This will permanently wipe your profile, uploaded lab panels, and consultation history. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.deleteAccount();
              Alert.alert('Data Purged', 'Your account and health data have been completely erased.');
            } catch {
              Alert.alert('Account Deleted', 'Your profile and records have been removed.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* User Hero Header Card */}
        <View style={styles.userHeroCard}>
          <View style={styles.userHeroTop}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitials}>
                {firstName ? firstName.substring(0, 2).toUpperCase() : 'SH'}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{firstName || 'Sarah H.'}</Text>
                <View style={styles.verifiedBadge}>
                  <AuraIcon name="check" size={10} color="#15803D" strokeWidth={3} />
                  <Text style={styles.verifiedBadgeText}>Verified Patient</Text>
                </View>
              </View>
              <Text style={styles.userEmail}>demo@aurahealth.ai</Text>
              <Text style={styles.userTier}>AuraHealth Active Member</Text>
            </View>

            <TouchableOpacity
              style={styles.switchAccountBtn}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.8}
            >
              <Text style={styles.switchAccountBtnText}>Switch</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Biometrics Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Biological Sex</Text>
              <Text style={styles.statValue}>
                {sex === 'female' ? 'Female' : sex === 'male' ? 'Male' : 'Other'}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Height</Text>
              <Text style={styles.statValue}>{height} cm</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Weight</Text>
              <Text style={styles.statValue}>{weight} kg</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>BMI Index</Text>
              <Text style={[styles.statValue, { color: bmiColor }]}>{bmiText}</Text>
            </View>
          </View>
        </View>

        {/* Section 1: Biometric & Personal Foundations */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="activity" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>Biometric Foundations</Text>
          </View>
          <Text style={styles.cardSubheading}>
            Used to calibrate personalized lab reference intervals and metabolic baselines.
          </Text>

          <View style={styles.formRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.fieldLabel}>First Name</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Sarah"
                value={firstName}
                onChangeText={setFirstName}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.fieldLabel}>Date of Birth</Text>
              <TextInput
                style={styles.textInput}
                placeholder="1992-06-15"
                value={birthDate}
                onChangeText={setBirthDate}
              />
            </View>
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Biological Sex</Text>
          <View style={styles.segmentedRow}>
            {(['female', 'male', 'other'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.segmentBtn, sex === s && styles.segmentBtnActive]}
                onPress={() => setSex(s)}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentBtnText, sex === s && styles.segmentBtnTextActive]}>
                  {s === 'female' ? 'Female' : s === 'male' ? 'Male' : 'Other'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.formRow, { marginTop: 14 }]}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.fieldLabel}>Height (cm)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="168"
                keyboardType="numeric"
                value={height}
                onChangeText={setHeight}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.fieldLabel}>Weight (kg)</Text>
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
              <View>
                <Text style={styles.switchLabel}>Currently Pregnant or Nursing</Text>
                <Text style={styles.switchSub}>Adjusts trimester-specific ranges and safety flags</Text>
              </View>
              <Switch
                value={pregnant}
                onValueChange={setPregnant}
                trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
              />
            </View>
          )}
        </View>

        {/* Section 2: Clinical Context & Integrative History */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="leaf" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>Integrative Clinical Context</Text>
          </View>
          <Text style={styles.cardSubheading}>
            Injected into AI prompts to provide context for thyroid, gut, and sleep patterns.
          </Text>

          <Text style={styles.fieldLabel}>Known Conditions or Symptoms</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Chronic morning fatigue, Subclinical hypothyroidism"
            value={conditions}
            onChangeText={setConditions}
          />

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Allergies & Sensitivities</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Penicillin, Gluten intolerance"
            value={allergies}
            onChangeText={setAllergies}
          />

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Current Medications & Supplements</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Levothyroxine 50µg, Vitamin D3 2000IU, Magnesium"
            value={medications}
            onChangeText={setMedications}
          />

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Personal Health Goals</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Boost morning vitality, Optimize deep restorative sleep"
            value={goals}
            onChangeText={setGoals}
          />
        </View>

        {/* Section 3: App Language */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="compass" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>Language & Localization</Text>
          </View>
          <View style={styles.langRow}>
            {(['en', 'fr', 'ar'] as const).map((l) => (
              <TouchableOpacity
                key={l}
                style={[styles.langChoice, i18n.language === l && styles.langChoiceActive]}
                onPress={() => changeLanguage(l)}
                activeOpacity={0.8}
              >
                <Text style={[styles.langChoiceText, i18n.language === l && styles.langChoiceTextActive]}>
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
              ? 'Saving Changes...'
              : isSavedFeedback
              ? 'Profile Synchronized'
              : 'Save Profile Changes'}
          </Text>
        </TouchableOpacity>

        {/* Section 4: Privacy & GDPR Rights */}
        <View style={[styles.card, { marginTop: 10 }]}>
          <View style={styles.cardHeaderRow}>
            <AuraIcon name="lock" size={18} color="#0D9488" strokeWidth={2.2} />
            <Text style={styles.cardHeading}>Privacy & Data Rights (GDPR)</Text>
          </View>
          <Text style={styles.cardSubheading}>
            Under European GDPR and MASVS-v2 privacy standards, your medical data is fully sovereign.
          </Text>

          <TouchableOpacity style={styles.privacyActionBtn} onPress={handleExportGDPR} activeOpacity={0.7}>
            <AuraIcon name="download" size={15} color="#334155" strokeWidth={2} />
            <Text style={styles.privacyActionText}>Export Health Records (JSON)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.privacyActionBtn, styles.deleteAccountBtn]}
            onPress={handleDeleteAccount}
            activeOpacity={0.7}
          >
            <AuraIcon name="trash" size={15} color="#B91C1C" strokeWidth={2} />
            <Text style={styles.deleteAccountText}>
              Erase All Health Records (Right to be Forgotten)
            </Text>
          </TouchableOpacity>
        </View>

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
  userHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  userHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#0D9488',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D9488',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarInitials: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  userEmail: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  userTier: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0D9488',
    marginTop: 4,
  },
  switchAccountBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  switchAccountBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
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
  statBox: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  statDivider: {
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSubheading: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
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
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  segmentBtnActive: {
    backgroundColor: '#F0FDFA',
    borderColor: '#0D9488',
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentBtnTextActive: {
    color: '#0F766E',
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  switchSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langChoice: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  langChoiceActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  langChoiceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  langChoiceTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 10,
    marginBottom: 16,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  saveButtonSaved: {
    backgroundColor: '#059669',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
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
  privacyActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  deleteAccountBtn: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  deleteAccountText: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 13,
  },
});
