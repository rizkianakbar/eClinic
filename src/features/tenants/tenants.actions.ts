'use server';

import { getHostTenant } from '@/lib/auth';
import type { ActionResult } from '@/lib/query';
import { createAdminClient } from '@/lib/supabase/admin';
import { looksAutomated, type SlugAvailability, signupSchema, siteLoginSchema, slugSchema } from './tenants.lib';
import { checkSlug, signInToClinic, signUpClinic } from './tenants.service';

async function onSite() {
  return (await getHostTenant()).kind === 'site';
}

export async function checkSlugAction(slug: string): Promise<ActionResult<SlugAvailability>> {
  if (!(await onSite())) return { ok: false, error: 'errors.generic' };

  const parsed = slugSchema.safeParse(slug);

  if (!parsed.success) {
    return { ok: true, data: { status: 'invalid', error: parsed.error.issues[0]?.message ?? 'errors.invalid' } };
  }

  return { ok: true, data: await checkSlug(createAdminClient(), parsed.data) };
}

export async function signUpAction(
  input: unknown,
  trap: { website?: string; startedAt?: number } = {},
): Promise<ActionResult<{ url: string }>> {
  if (!(await onSite())) return { ok: false, error: 'errors.generic' };
  // A bot gets the same answer as any failure: nothing to learn from.
  if (looksAutomated(trap)) return { ok: false, error: 'tenants.errors.signupFailed' };

  const parsed = signupSchema.safeParse(input);

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'errors.invalid' };

  return signUpClinic(createAdminClient(), parsed.data);
}

export async function siteSignInAction(input: unknown): Promise<ActionResult<{ url: string }>> {
  if (!(await onSite())) return { ok: false, error: 'errors.generic' };

  const parsed = siteLoginSchema.safeParse(input);

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'errors.invalid' };

  return signInToClinic(createAdminClient(), parsed.data);
}
