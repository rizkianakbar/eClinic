import { afterEach, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { demoLoginsLocked } from './auth.service';

afterEach(() => vi.unstubAllEnvs());

it('locks logins only on the public demo', () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('DEMO_LOGIN', 'true');
  expect(demoLoginsLocked('demo')).toBe(true);
  expect(demoLoginsLocked('klinik-sehat')).toBe(false);

  vi.stubEnv('NODE_ENV', 'development');
  expect(demoLoginsLocked('demo')).toBe(false);
});
