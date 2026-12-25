export const LOCALES = ['id', 'en'] as const;

export type AppLocale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = 'id';

export const LOCALE_COOKIE = 'locale';

export const PRINT_HEADER = 'x-print';

export const INTL_LOCALE: Record<AppLocale, string> = { id: 'id-ID', en: 'en-GB' };

export function isLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}
