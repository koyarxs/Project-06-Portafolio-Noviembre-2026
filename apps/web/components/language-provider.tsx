'use client';

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { navigationLocales, type NavigationLocale } from './navigation-locales';
import { translate } from '../lib/portfolio-translations';

const storageKey = 'veltrix-language';
const LanguageContext = createContext<{ locale: NavigationLocale; select: (locale: NavigationLocale) => void }>({
  locale: 'es', select: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<NavigationLocale>('es');
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved && Object.hasOwn(navigationLocales, saved)) setLocale(saved as NavigationLocale);
    } catch { /* Storage can be disabled. */ }
  }, []);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  function select(next: NavigationLocale) {
    setLocale(next);
    try { window.localStorage.setItem(storageKey, next); } catch { /* Keep the choice for this visit. */ }
  }

  return <LanguageContext.Provider value={{ locale, select }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const language = useContext(LanguageContext);
  return { ...language, t: (source: string) => translate(source, language.locale) };
}

export function Text({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  return typeof children === 'string' ? t(children) : children;
}

export function AnimatedText({ source, className, indexProperty }: {
  source: string;
  className?: string;
  indexProperty: '--word-index' | '--word-offset';
}) {
  const { t } = useLanguage();
  return Array.from(t(source).matchAll(/\S+|\s+/g), ({ 0: part, index }, position) =>
    part.trim() ? <span key={index} className={className} style={{
      [indexProperty]: indexProperty === '--word-index' ? Math.floor(position / 2) : index,
    } as CSSProperties}>{part}</span> : part);
}
