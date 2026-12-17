import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Globe } from 'lucide-react';
import type { Recipe, SupportedLanguage } from '../../shared/types.ts';
import { LANGUAGE_LIST, type LocaleDictionary } from './types.ts';
import { EN_LOCALE } from './locales/en.ts';
import { HI_LOCALE } from './locales/hi.ts';
import { TE_LOCALE } from './locales/te.ts';
import { ES_LOCALE } from './locales/es.ts';
import { JA_LOCALE } from './locales/ja.ts';
import { FR_LOCALE } from './locales/fr.ts';

const LANG_STORAGE_KEY = 'kitchen_panic_language_v1';
const LANG_ONBOARDED_KEY = 'kitchen_panic_lang_onboarded_v1';

const LOCALES: Record<SupportedLanguage, LocaleDictionary> = {
  en: EN_LOCALE,
  hi: HI_LOCALE,
  te: TE_LOCALE,
  es: ES_LOCALE,
  ja: JA_LOCALE,
  fr: FR_LOCALE,
};

interface I18nContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
  t: (key: string, fallback?: string) => string;
  translateIngredient: (id: string, fallbackName: string) => string;
  translateCategory: (cat: string) => string;
  translateRecipe: (recipe: Recipe) => { name: string; tagline: string; category: string };
  translateDisaster: (
    id: string,
    fallbackTitle: string,
    fallbackSubtitle: string,
    fallbackAction: string
  ) => { title: string; subtitle: string; actionLabel: string };
  translateCookingAction: (
    id: string,
    fallbackLabel: string,
    fallbackHint: string
  ) => { label: string; shortHint: string };
  formatNumber: (value: number) => string;
  formatDate: (ts: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as SupportedLanguage | null;
    if (saved && LOCALES[saved]) return saved;
  } catch {
    // ignore storage access issues
  }
  return 'en';
}

export const I18nProvider: React.FC<{
  children: React.ReactNode;
  serverLanguage?: SupportedLanguage;
  onPersistLanguage?: (lang: SupportedLanguage) => void;
}> = ({ children, serverLanguage, onPersistLanguage }) => {
  const [lang, setLangState] = useState<SupportedLanguage>(readInitialLanguage);

  useEffect(() => {
    if (serverLanguage && LOCALES[serverLanguage] && serverLanguage !== lang) {
      setLangState(serverLanguage);
      try {
        localStorage.setItem(LANG_STORAGE_KEY, serverLanguage);
      } catch {
        // ignore
      }
    }
  }, [serverLanguage, lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback(
    (next: SupportedLanguage) => {
      if (!LOCALES[next]) return;
      setLangState(next);
      try {
        localStorage.setItem(LANG_STORAGE_KEY, next);
        localStorage.setItem(LANG_ONBOARDED_KEY, '1');
      } catch {
        // ignore
      }
      onPersistLanguage?.(next);
    },
    [onPersistLanguage]
  );

  const dict = LOCALES[lang] ?? EN_LOCALE;

  const t = useCallback(
    (key: string, fallback?: string): string => {
      return dict.ui[key] ?? EN_LOCALE.ui[key] ?? fallback ?? key;
    },
    [dict]
  );

  const translateIngredient = useCallback(
    (id: string, fallbackName: string): string => {
      return dict.ingredients[id] ?? EN_LOCALE.ingredients[id] ?? fallbackName;
    },
    [dict]
  );

  const translateCategory = useCallback(
    (cat: string): string => {
      return dict.categories[cat] ?? EN_LOCALE.categories[cat] ?? cat;
    },
    [dict]
  );

  const translateRecipe = useCallback(
    (recipe: Recipe) => {
      const rec = dict.recipes[recipe.id];
      return {
        name: rec?.name ?? recipe.name,
        tagline: rec?.tagline ?? recipe.tagline,
        category: dict.categories[recipe.category] ?? recipe.category,
      };
    },
    [dict]
  );

  const translateDisaster = useCallback(
    (id: string, fallbackTitle: string, fallbackSubtitle: string, fallbackAction: string) => {
      const d = dict.disasters[id] ?? EN_LOCALE.disasters[id];
      return {
        title: d?.title ?? fallbackTitle,
        subtitle: d?.subtitle ?? fallbackSubtitle,
        actionLabel: d?.actionLabel ?? fallbackAction,
      };
    },
    [dict]
  );

  const translateCookingAction = useCallback(
    (id: string, fallbackLabel: string, fallbackHint: string) => {
      const c = dict.cooking[id] ?? EN_LOCALE.cooking[id];
      return {
        label: c?.label ?? fallbackLabel,
        shortHint: c?.shortHint ?? fallbackHint,
      };
    },
    [dict]
  );

  const formatNumber = useCallback(
    (value: number) => {
      try {
        return new Intl.NumberFormat(lang).format(value);
      } catch {
        return String(value);
      }
    },
    [lang]
  );

  const formatDate = useCallback(
    (ts: number) => {
      try {
        return new Intl.DateTimeFormat(lang, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(ts));
      } catch {
        return new Date(ts).toLocaleDateString();
      }
    },
    [lang]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t,
      translateIngredient,
      translateCategory,
      translateRecipe,
      translateDisaster,
      translateCookingAction,
      formatNumber,
      formatDate,
    }),
    [
      lang,
      setLang,
      t,
      translateIngredient,
      translateCategory,
      translateRecipe,
      translateDisaster,
      translateCookingAction,
      formatNumber,
      formatDate,
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside <I18nProvider>');
  }
  return ctx;
}

export const LanguageSelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { lang, setLang, t } = useI18n();
  return (
    <label className="inline-flex items-center gap-1.5 rounded-xl bg-white border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] px-2.5 py-1.5 text-xs font-extrabold text-[#3B2322] min-h-[40px]">
      <Globe className="w-3.5 h-3.5 text-[#7C4DFF] shrink-0" aria-hidden="true" />
      <span className="sr-only">{t('nav.language')}</span>
      <select
        aria-label={t('nav.language')}
        value={lang}
        onChange={(e) => setLang(e.target.value as SupportedLanguage)}
        className="bg-transparent font-extrabold text-xs text-[#3B2322] focus:outline-none cursor-pointer"
      >
        {LANGUAGE_LIST.map((l) => (
          <option key={l.code} value={l.code}>
            {compact ? l.badge : `${l.nativeName} (${l.badge})`}
          </option>
        ))}
      </select>
    </label>
  );
};

export const LanguageOnboardingBanner: React.FC = () => {
  const { lang, setLang, t } = useI18n();
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(LANG_ONBOARDED_KEY);
    } catch {
      return false;
    }
  });

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(LANG_ONBOARDED_KEY, '1');
    } catch {
      // ignore
    }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label={t('onboarding.chooseLang')}
      className="bg-[#FFF3B0] border-b-2 border-[#3B2322] px-4 py-2.5 flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold text-[#3B2322]"
    >
      <Globe className="w-4 h-4 text-[#D97706] shrink-0" />
      <span>{t('onboarding.chooseLang')}:</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {LANGUAGE_LIST.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => {
              setLang(item.code);
              dismiss();
            }}
            className={`px-2.5 py-1 rounded-lg border-2 text-xs font-extrabold cursor-pointer min-h-[34px] ${
              lang === item.code
                ? 'bg-[#3B2322] text-white border-[#3B2322]'
                : 'bg-white text-[#3B2322] border-[#3B2322]/40 hover:border-[#3B2322]'
            }`}
          >
            {item.nativeName}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="px-2.5 py-1 rounded-lg bg-white border border-[#3B2322]/40 text-xs font-extrabold cursor-pointer"
      >
        {t('onboarding.continue')}
      </button>
    </div>
  );
};

export { LANGUAGE_LIST };
