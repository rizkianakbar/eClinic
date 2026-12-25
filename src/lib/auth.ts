import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { type AppLocale, DEFAULT_LOCALE, isLocale } from '@/i18n/locales';
import type { Database } from './supabase/database.types';
import { createClient } from './supabase/server';
import { type HostTenant, tenantFromHost } from './tenant';

export type Role = Database['public']['Enums']['user_role'];

export type Branch = { id: string; name: string; address: string | null };

export type Account = {
  userId: string;
  role: Role;
  fullName: string;
  locale: AppLocale;
  organizationName: string;
  organizationSlug: string;
  branches: Branch[];
  multiBranch: boolean;
};

export type Session = Account & {
  clinicId: string;
  clinicName: string;
  idleLogoutMinutes: number;
};

export type SessionState =
  | { kind: 'signed-out' }
  | { kind: 'needs-branch'; account: Account }
  | { kind: 'ready'; session: Session };

export const getHostTenant = cache(async (): Promise<HostTenant> => {
  const store = await headers();

  return tenantFromHost(store.get('x-forwarded-host') ?? store.get('host'));
});

export const getSessionState = cache(async (): Promise<SessionState> => {
  const tenant = await getHostTenant();

  if (tenant.kind !== 'clinic') return { kind: 'signed-out' };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;

  if (!userId) return { kind: 'signed-out' };

  const [{ data: profile }, { data: branches }] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'active_clinic_id, role, full_name, is_active, locale, organization:organizations(name, slug), clinic:clinics!profiles_active_clinic_id_fkey(name, idle_logout_minutes)',
      )
      .eq('id', userId)
      .maybeSingle(),
    supabase.rpc('my_clinics'),
  ]);

  if (!profile?.is_active || !profile.organization || profile.organization.slug !== tenant.slug) {
    return { kind: 'signed-out' };
  }

  const account: Account = {
    userId,
    role: profile.role,
    fullName: profile.full_name,
    locale: isLocale(profile.locale) ? profile.locale : DEFAULT_LOCALE,
    organizationName: profile.organization.name,
    organizationSlug: profile.organization.slug,
    branches: (branches ?? []).map((branch) => ({ id: branch.id, name: branch.name, address: branch.address })),
    multiBranch: (branches?.[0]?.organization_branches ?? 1) > 1,
  };

  // The clinics row is readable only while it is a valid active branch (RLS: auth_clinic_id()).
  const active = account.branches.find((branch) => branch.id === profile.active_clinic_id);

  if (!active || !profile.clinic) return { kind: 'needs-branch', account };

  return {
    kind: 'ready',
    session: {
      ...account,
      clinicId: active.id,
      clinicName: profile.clinic.name,
      idleLogoutMinutes: profile.clinic.idle_logout_minutes,
    },
  };
});

export async function getSession(): Promise<Session | null> {
  const state = await getSessionState();

  return state.kind === 'ready' ? state.session : null;
}

/** Via /auth/signout, which clears a stale cookie: going straight to /login would bounce back here. */
export async function requireRole(...roles: Role[]) {
  const state = await getSessionState();

  if (state.kind === 'needs-branch') redirect(state.account.role === 'owner' ? '/company' : '/branch');
  if (state.kind !== 'ready') redirect('/auth/signout');

  const { session } = state;

  if (roles.length > 0 && !roles.includes(session.role)) redirect('/dashboard');

  return session;
}

export async function requireAccount(): Promise<{ account: Account; currentId: string | null }> {
  const state = await getSessionState();

  if (state.kind === 'signed-out') redirect('/auth/signout');

  return state.kind === 'ready'
    ? { account: state.session, currentId: state.session.clinicId }
    : { account: state.account, currentId: null };
}

export async function requireCompanyOwner(): Promise<{ account: Account; currentId: string | null }> {
  const scope = await requireAccount();

  if (scope.account.role !== 'owner') redirect('/dashboard');

  return scope;
}
