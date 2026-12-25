import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import Script from 'next/script';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { getHostTenant } from '@/lib/auth';
import { Providers } from './providers';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  const description = `${t('app.description')}. ${t('auth.login.modules')}.`;

  return {
    title: { default: 'eClinic', template: '%s · eClinic' },
    description,
    applicationName: 'eClinic',
    robots: { index: false, follow: false },
    openGraph: { type: 'website', siteName: 'eClinic', title: 'eClinic', description, locale: 'id_ID' },
    twitter: { card: 'summary_large_image', title: 'eClinic', description },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#ffffff',
  colorScheme: 'light',
};

// The whole catalogue would add ~110 KB to every landing page's HTML.
const SITE_NAMESPACES = ['site', 'tenants', 'journey', 'common', 'errors', 'validation'] as const;

async function clientMessages() {
  const [tenant, messages] = await Promise.all([getHostTenant(), getMessages()]);

  if (tenant.kind !== 'site') return messages;

  return Object.fromEntries(SITE_NAMESPACES.map((namespace) => [namespace, messages[namespace]]));
}

// Applies the saved text size before first paint (no flash of the wrong size).
const TEXT_SIZE_SCRIPT = `try{var s=localStorage.getItem("eClinic:text-size");if(s==="large"||s==="xlarge")document.documentElement.dataset.textSize=s}catch(e){}`;

export default async function RootLayout(props: LayoutProps<'/'>) {
  const [locale, messages] = await Promise.all([getLocale(), clientMessages()]);

  return (
    <html lang={locale} className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      {/* Browser extensions add attributes to <body> before hydration. */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <Providers>{props.children}</Providers>
        </NextIntlClientProvider>
        <Script id="text-size" strategy="beforeInteractive">
          {TEXT_SIZE_SCRIPT}
        </Script>
      </body>
    </html>
  );
}
