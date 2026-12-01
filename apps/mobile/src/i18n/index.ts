import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager, Platform } from 'react-native';
import * as Localization from 'expo-localization';

import en from './locales/en.json';
import fr from './locales/fr.json';
import ar from './locales/ar.json';
import {
  persistLocalePreference,
  readStoredLocaleAsync,
  readStoredLocaleSync,
} from '../services/secureStorage';

export type SupportedLocale = 'en' | 'fr' | 'ar';

const resources = {
  en: { translation: en },
  fr: { translation: fr },
  ar: { translation: ar },
};

const getInitialLocale = (): SupportedLocale => {
  const persisted = readStoredLocaleSync();
  if (persisted) return persisted;

  try {
    const locales = Localization.getLocales();
    if (locales && locales.length > 0) {
      const code = locales[0].languageCode;
      if (code === 'fr' || code === 'ar') {
        return code;
      }
    }
  } catch {
    // Fallback cleanly in non-native environments
  }
  return 'en';
};

const applyDirection = (lang: SupportedLocale) => {
  const isRTL = lang === 'ar';
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  }
  if (I18nManager.isRTL !== isRTL) {
    I18nManager.allowRTL(isRTL);
    I18nManager.forceRTL(isRTL);
  }
};

const initialLang = getInitialLocale();

i18n.use(initReactI18next).init({
  compatibilityJSON: 'v3',
  resources,
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

applyDirection(initialLang);

export const hydrateLanguagePreference = async (): Promise<SupportedLocale> => {
  const persisted = await readStoredLocaleAsync();
  const target = persisted || initialLang;
  if (i18n.language !== target) {
    await i18n.changeLanguage(target);
  }
  applyDirection(target);
  return target;
};

export const changeLanguage = async (lang: SupportedLocale) => {
  persistLocalePreference(lang);
  await i18n.changeLanguage(lang);
  applyDirection(lang);
};

export default i18n;
