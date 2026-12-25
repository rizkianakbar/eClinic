import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { getSessionState } from '@/lib/auth';
import { CLINIC_TIME_ZONE } from '@/lib/dates';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, PRINT_HEADER } from './locales';

export default getRequestConfig(async () => {
  const [state, cookieStore, headerStore] = await Promise.all([getSessionState(), cookies(), headers()]);
  const signedIn = state.kind === 'ready' ? state.session : state.kind === 'needs-branch' ? state.account : null;
  const remembered = cookieStore.get(LOCALE_COOKIE)?.value;

  const locale = headerStore.has(PRINT_HEADER)
    ? DEFAULT_LOCALE
    : (signedIn?.locale ?? (isLocale(remembered) ? remembered : DEFAULT_LOCALE));

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: CLINIC_TIME_ZONE,
  };
});
