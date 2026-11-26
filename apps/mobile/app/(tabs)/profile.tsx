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
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Typography } from '../../src/theme/typography';
import { useProfileStore, HealthProfile } from '../../src/store/profileStore';
import { changeLanguage } from '../../src/i18n';
import { apiClient } from '../../src/services/apiClient';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { profile, fetchProfile, saveProfile, isLoading, isSaved } = useProfileStore();

  const [firstName, setFirstName] = useState('Sarah');
  const [birthDate, setBirthDate] = useState('1992-06-15');
  const [sex, setSex] = useState<'female' | 'male' | 'other'>('female');
  const [height, setHeight] = useState('168');
  const [weight, setWeight] = useState('62.5');
  const [pregnant, setPregnant] = useState(false);
  const [conditions, setConditions] = useState('Fatigue matinale persistante, Hypothyroïdie fruste');
  const [allergies, setAllergies] = useState('Pénicilline');
  const [medications, setMedications] = useState('Levothyroxine 50µg, Vitamine D3 2000UI');
  const [goals, setGoals] = useState('Retrouver mon énergie matinale, Optimiser mon sommeil profond');

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || '');
      setBirthDate(profile.birth_date || '1990-01-01');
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
    }
  }, [profile]);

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
      Alert.alert('Saved', t('profile.savedSuccess'));
    }
  };

  const handleExportGDPR = async () => {
    try {
      const data = await apiClient.exportData();
      Alert.alert(
        'GDPR Data Portability',
        `Successfully generated portable export with ${data.consents.length} consents and health records.`
      );
    } catch {
      Alert.alert('Export Failed', 'Could not export data at this time.');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account & Health Data',
      'This will permanently erase your account, medical reports, profile, and all chat history under GDPR Article 17. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.deleteAccount();
              Alert.alert('Purged', 'All your data has been deleted.');
            } catch {
              Alert.alert('Error', 'Account deletion failed.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[Typography.h1, styles.screenTitle]}>{t('profile.title')}</Text>

        {/* Account & Login Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Compte & Authentification</Text>
          <View style={styles.accountRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.accountLabel}>Statut du compte :</Text>
              <Text style={styles.accountEmail}>demo@aurahealth.ai</Text>
            </View>
            <TouchableOpacity
              style={styles.loginBtn}
              onPress={() => router.push('/(auth)/login')}
            >
              <Text style={styles.loginBtnText}>Se connecter / Changer</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Language Selection */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Language / Langue / اللغة</Text>
          <View style={styles.langBtnRow}>
            {(['en', 'fr', 'ar'] as const).map((l) => (
              <TouchableOpacity
                key={l}
                style={[styles.langBtn, i18n.language === l && styles.langBtnActive]}
                onPress={() => changeLanguage(l)}
              >
                <Text
                  style={[styles.langBtnText, i18n.language === l && styles.langBtnTextActive]}
                >
                  {l === 'en' ? 'English' : l === 'fr' ? 'Français' : 'العربية'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Profile Form */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Biometric & Personal Data</Text>

          <Text style={styles.label}>{t('profile.firstName')}</Text>
          <TextInput
            style={styles.input}
            placeholder="Amira"
            value={firstName}
            onChangeText={setFirstName}
          />

          <Text style={styles.label}>{t('profile.birthDate')} (YYYY-MM-DD)*</Text>
          <TextInput
            style={styles.input}
            placeholder="1990-01-01"
            value={birthDate}
            onChangeText={setBirthDate}
          />

          <Text style={styles.label}>{t('profile.sex')}*</Text>
          <View style={styles.sexRow}>
            {(['female', 'male', 'other'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sexOption, sex === s && styles.sexOptionActive]}
                onPress={() => setSex(s)}
              >
                <Text style={[styles.sexOptionText, sex === s && styles.sexOptionTextActive]}>
                  {t(`profile.${s}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>{t('profile.height')}</Text>
              <TextInput
                style={styles.input}
                placeholder="165"
                keyboardType="numeric"
                value={height}
                onChangeText={setHeight}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.label}>{t('profile.weight')}</Text>
              <TextInput
                style={styles.input}
                placeholder="62"
                keyboardType="numeric"
                value={weight}
                onChangeText={setWeight}
              />
            </View>
          </View>

          {sex === 'female' && (
            <View style={styles.switchRow}>
              <Text style={styles.label}>{t('profile.pregnant')}</Text>
              <Switch value={pregnant} onValueChange={setPregnant} />
            </View>
          )}

          <Text style={styles.label}>{t('profile.conditions')} (comma separated)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Mild Hashimoto's, Seasonal allergies"
            value={conditions}
            onChangeText={setConditions}
          />

          <Text style={styles.label}>{t('profile.allergies')} (comma separated)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Penicillin, Pollen"
            value={allergies}
            onChangeText={setAllergies}
          />

          <Text style={styles.label}>{t('profile.medications')} (comma separated)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Levothyroxine 50mcg, Vitamin D3"
            value={medications}
            onChangeText={setMedications}
          />

          <Text style={styles.label}>{t('profile.goals')} (comma separated)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Optimize thyroid, Deeper sleep"
            value={goals}
            onChangeText={setGoals}
          />

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isLoading}>
            <Text style={styles.saveBtnText}>
              {isLoading ? t('common.loading') : t('common.save')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* GDPR Privacy Actions */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Privacy & GDPR Rights</Text>
          <TouchableOpacity style={styles.gdprBtn} onPress={handleExportGDPR}>
            <Text style={styles.gdprBtnText}>📥 Export My Health Data (JSON)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.gdprBtn, styles.deleteBtn]}
            onPress={handleDeleteAccount}
          >
            <Text style={[styles.gdprBtnText, styles.deleteBtnText]}>
              🗑️ Delete My Account & All Health Data
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    padding: 20,
  },
  screenTitle: {
    color: Colors.text,
    marginBottom: 20,
  },
  sectionCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginBottom: 16,
  },
  langBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  langBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  langBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  langBtnTextActive: {
    color: '#FFFFFF',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text,
  },
  row: {
    flexDirection: 'row',
  },
  sexRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sexOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  sexOptionActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  sexOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  sexOptionTextActive: {
    color: Colors.primaryDark,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  gdprBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: '#F8FAFC',
  },
  gdprBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  deleteBtn: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  deleteBtnText: {
    color: Colors.dangerDark,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  accountLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 2,
  },
  accountEmail: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  loginBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
});
