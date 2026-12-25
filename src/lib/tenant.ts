export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? 'localhost:3000').toLowerCase();

export const DEMO_SLUG = 'demo';

export const RESERVED_SLUGS = new Set([
  'www',
  'app',
  'api',
  'admin',
  'auth',
  'login',
  'signup',
  'daftar',
  'masuk',
  'mail',
  'email',
  'smtp',
  'ftp',
  'cdn',
  'static',
  'assets',
  'docs',
  'help',
  'support',
  'status',
  'blog',
  'billing',
  'dashboard',
  'clinic',
  'klinik',
  'test',
  'staging',
  'dev',
  'internal',
  'root',
  'system',
  'satusehat',
  'bpjs',
  'kemenkes',
  DEMO_SLUG,
]);

export type HostTenant = { kind: 'site' } | { kind: 'clinic'; slug: string };

export function tenantFromHost(host: string | null | undefined, rootDomain = ROOT_DOMAIN): HostTenant {
  const name = (host ?? '').trim().toLowerCase();

  if (!name || name === rootDomain || name === `www.${rootDomain}`) return { kind: 'site' };

  if (name.endsWith(`.${rootDomain}`)) {
    return { kind: 'clinic', slug: name.slice(0, -rootDomain.length - 1) };
  }

  return { kind: 'clinic', slug: DEMO_SLUG };
}

/** Lowercase letters, digits and single hyphens, 3–32 long, no hyphen at either end (one DNS label). */
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/;

export type SlugProblem = 'short' | 'long' | 'format' | 'reserved';

export function slugProblem(slug: string): SlugProblem | null {
  if (slug.length < 3) return 'short';
  if (slug.length > 32) return 'long';
  if (!SLUG_PATTERN.test(slug) || slug.includes('--')) return 'format';
  if (RESERVED_SLUGS.has(slug)) return 'reserved';

  return null;
}

const GENERIC_WORDS = new Set(['klinik', 'pratama', 'clinic', 'group', 'grup', 'pt', 'cv', 'tbk']);

export function suggestSlug(clinicName: string) {
  const words = clinicName
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  const meaningful = words.filter((word) => !GENERIC_WORDS.has(word));
  const slug = (meaningful.length > 0 ? meaningful : words).join('-').slice(0, 32).replace(/-+$/, '');

  return slug;
}

export function protocolFor(rootDomain = ROOT_DOMAIN) {
  return rootDomain.startsWith('localhost') || rootDomain.startsWith('127.') ? 'http' : 'https';
}

export function clinicUrl(slug: string, path = '/', rootDomain = ROOT_DOMAIN) {
  return `${protocolFor(rootDomain)}://${slug}.${rootDomain}${path}`;
}

export function siteUrl(path = '/', rootDomain = ROOT_DOMAIN) {
  return `${protocolFor(rootDomain)}://${rootDomain}${path}`;
}

export function clinicHost(slug: string, rootDomain = ROOT_DOMAIN) {
  return `${slug}.${rootDomain}`;
}

/** `request.url` can name the server's own host instead of the clinic's subdomain. */
export function urlOnRequestHost(request: { url: string; headers: Headers }, path: string) {
  const base = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const protocol = request.headers.get('x-forwarded-proto');

  if (host) base.host = host;
  if (protocol) base.protocol = `${protocol}:`;

  return new URL(path, base);
}
