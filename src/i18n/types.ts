import type { SupportedLanguage } from '../../shared/types.ts';

export interface LanguageMeta {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  badge: string;
}

export const LANGUAGE_LIST: LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', badge: 'EN' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', badge: 'HI' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', badge: 'TE' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', badge: 'ES' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', badge: 'JA' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', badge: 'FR' },
];

export interface LocaleDictionary {
  ui: Record<string, string>;
  ingredients: Record<string, string>;
  categories: Record<string, string>;
  disasters: Record<
    string,
    { title: string; subtitle: string; actionLabel: string; effectHint?: string }
  >;
  cooking: Record<string, { label: string; shortHint: string }>;
  recipes: Record<string, { name: string; tagline?: string }>;
}
