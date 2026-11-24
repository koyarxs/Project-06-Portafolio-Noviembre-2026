import type { NavigationLocale } from '../components/navigation-locales';
import catalog from './portfolio-translations.json';

const translations: Readonly<Record<string, readonly string[]>> = catalog;

export function translate(source: string, locale: NavigationLocale): string {
  if (locale === 'es' || !Object.hasOwn(translations, source)) return source;
  return translations[source][locale === 'en' ? 0 : 1] ?? source;
}
