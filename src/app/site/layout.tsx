import type { Metadata } from 'next';
import { SITE_ORIGIN } from '@/features/site/site-seo';

export const metadata: Metadata = {
  metadataBase: SITE_ORIGIN,
  title: { default: 'eClinic', template: '%s · eClinic' },
  applicationName: 'eClinic',
  creator: 'eClinic',
  publisher: 'eClinic',
  category: 'healthcare software',
};

export default function SiteLayout(props: LayoutProps<'/site'>) {
  return <div className="flex min-h-dvh flex-col bg-background">{props.children}</div>;
}
