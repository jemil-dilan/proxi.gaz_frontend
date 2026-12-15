import { createContext, createElement, useContext, useMemo, useState, type ReactNode } from 'react';
import { fr, type MessageKey } from './messages.fr';
import { en } from './messages.en';

export type { MessageKey };

export type Language = 'fr' | 'en';

const dictionaries: Record<Language, Record<MessageKey, string>> = { fr, en };
const STORAGE_KEY = 'proxigaz.language';

export type Translator = (key: MessageKey, params?: Record<string, string | number>) => string;

function translate(language: Language): Translator {
  return (key, params) => {
    let text: string = dictionaries[language][key] ?? dictionaries.fr[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  };
}

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translator;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'fr' || stored === 'en') return stored;
  } catch {
    // storage unavailable — default below
  }
  return 'fr';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage: (next) => {
        setLanguageState(next);
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // ignore
        }
      },
      t: translate(language),
    }),
    [language],
  );

  return createElement(I18nContext.Provider, { value }, children);
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>');
  return context;
}
