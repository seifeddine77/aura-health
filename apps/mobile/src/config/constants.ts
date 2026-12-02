export const STORAGE_KEYS = {
  AUTH_SESSION: 'aurahealth_session_v1',
  CONSTITUTION_CACHE: 'aurahealth_constitution_cache_v1',
} as const;

export const LEGAL_POLICY = {
  EFFECTIVE_DATE: 'November 24, 2026',
  POLICY_VERSION: '1.0',
  DPO_EMAIL: 'privacy@aurahealth.ai',
} as const;

export const SUBSCRIPTION_PLANS = {
  yearly: {
    id: 'yearly' as const,
    name: 'Annual Membership',
    priceLabel: '$79.99 / year',
    subLabel: '$6.66 / month — Billed annually',
    badge: 'SAVE 33%',
  },
  monthly: {
    id: 'monthly' as const,
    name: 'Monthly Membership',
    priceLabel: '$9.99 / month',
    subLabel: 'Cancel anytime',
    badge: undefined,
  },
} as const;

export interface EmergencyDispatcher {
  id: string;
  regionCode: string;
  badgeBg: string;
  badgeText: string;
  title: string;
  titleKey?: string;
  subtitle: string;
  subtitleKey?: string;
  dialNumber: string;
  callLabel: string;
  callLabelKey?: string;
}

export const EMERGENCY_DISPATCHERS: EmergencyDispatcher[] = [
  {
    id: 'tn-samu',
    regionCode: 'TN',
    badgeBg: '#FEE2E2',
    badgeText: '#991B1B',
    title: 'Tunisia: 190 SAMU',
    titleKey: 'emergencyExtra.tnSamuTitle',
    subtitle: 'Urgence Médicale (SAMU Tunisie)',
    subtitleKey: 'emergencyExtra.tnSamuSub',
    dialNumber: '190',
    callLabel: 'Call 190',
    callLabelKey: 'emergencyExtra.tnSamuBtn',
  },
  {
    id: 'tn-civil',
    regionCode: 'TN',
    badgeBg: '#FEE2E2',
    badgeText: '#991B1B',
    title: 'Tunisia: 198 Civil Protection',
    titleKey: 'emergencyExtra.tnCivilTitle',
    subtitle: "Fire & Emergency Rescue (Protection Civile)",
    subtitleKey: 'emergencyExtra.tnCivilSub',
    dialNumber: '198',
    callLabel: 'Call 198',
    callLabelKey: 'emergencyExtra.tnCivilBtn',
  },
  {
    id: 'fr-eu',
    regionCode: 'FR/EU',
    badgeBg: '#DBEAFE',
    badgeText: '#1E40AF',
    title: 'France & Europe: 15 / 112',
    titleKey: 'emergencyExtra.frEuTitle',
    subtitle: 'Urgences Médicales SAMU / EU Emergency',
    subtitleKey: 'emergencyExtra.frEuSub',
    dialNumber: '15',
    callLabel: 'Call 15',
    callLabelKey: 'emergencyExtra.frEuBtn',
  },
  {
    id: 'us-ca',
    regionCode: 'US/CA',
    badgeBg: '#E0F2FE',
    badgeText: '#0369A1',
    title: 'USA & Canada: 911',
    titleKey: 'emergencyExtra.usCaTitle',
    subtitle: 'National Emergency Dispatch (Crisis Line: 988)',
    subtitleKey: 'emergencyExtra.usCaSub',
    dialNumber: '911',
    callLabel: 'Call 911',
    callLabelKey: 'emergencyExtra.usCaBtn',
  },
  {
    id: 'uk',
    regionCode: 'UK',
    badgeBg: '#F1F5F9',
    badgeText: '#334155',
    title: 'United Kingdom: 999',
    titleKey: 'emergencyExtra.ukTitle',
    subtitle: 'Emergency Ambulance & Medical Dispatch',
    subtitleKey: 'emergencyExtra.ukSub',
    dialNumber: '999',
    callLabel: 'Call 999',
    callLabelKey: 'emergencyExtra.ukBtn',
  },
];
