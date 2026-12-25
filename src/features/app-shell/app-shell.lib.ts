import { CASHIER_ROLES } from '@/features/billing/billing.constants';
import { PHARMACY_ROLES } from '@/features/inventory/inventory.constants';
import { PATIENT_EDITOR_ROLES, PATIENT_VIEWER_ROLES } from '@/features/patients/patients.constants';
import { QUEUE_VIEWER_ROLES } from '@/features/queue/queue.lib';
import type { Role } from '@/lib/auth';

export type NavIcon =
  | 'home'
  | 'register'
  | 'patients'
  | 'queue'
  | 'prescriptions'
  | 'stock'
  | 'cashier'
  | 'reports'
  | 'expenses'
  | 'settings';

export type NavItem = {
  href: string;
  label:
    | 'dashboard'
    | 'registration'
    | 'patients'
    | 'queue'
    | 'pharmacy'
    | 'cashier'
    | 'inventory'
    | 'reports'
    | 'expenses'
    | 'settings'
    | 'companyOverview'
    | 'companyBranches'
    | 'companyStaff'
    | 'companySettings';
  icon: NavIcon;
  group: 'service' | 'management';
  roles: readonly Role[] | 'all';
};

export const NAV_ITEMS: readonly NavItem[] = [
  {
    href: '/dashboard',
    label: 'dashboard',
    icon: 'home',
    group: 'service',
    roles: ['owner', 'admin', 'doctor', 'nurse'],
  },
  {
    href: '/registration',
    label: 'registration',
    icon: 'register',
    group: 'service',
    roles: PATIENT_EDITOR_ROLES,
  },
  {
    href: '/patients',
    label: 'patients',
    icon: 'patients',
    group: 'service',
    roles: PATIENT_VIEWER_ROLES,
  },
  {
    href: '/queue',
    label: 'queue',
    icon: 'queue',
    group: 'service',
    roles: QUEUE_VIEWER_ROLES,
  },
  {
    href: '/pharmacy',
    label: 'pharmacy',
    icon: 'prescriptions',
    group: 'service',
    roles: ['pharmacist'],
  },
  {
    href: '/cashier',
    label: 'cashier',
    icon: 'cashier',
    group: 'service',
    roles: CASHIER_ROLES,
  },
  {
    href: '/inventory',
    label: 'inventory',
    icon: 'stock',
    group: 'management',
    roles: PHARMACY_ROLES,
  },
  {
    href: '/reports',
    label: 'reports',
    icon: 'reports',
    group: 'management',
    roles: ['owner'],
  },
  {
    href: '/expenses',
    label: 'expenses',
    icon: 'expenses',
    group: 'management',
    roles: ['owner'],
  },
  {
    href: '/settings',
    label: 'settings',
    icon: 'settings',
    group: 'management',
    roles: ['owner', 'admin'],
  },
];

export const STATION_HOME: Partial<Record<Role, string>> = {
  front_desk: '/registration',
  pharmacist: '/pharmacy',
  cashier: '/cashier',
};

export const COMPANY_NAV_ITEMS: readonly NavItem[] = [
  {
    href: '/company',
    label: 'companyOverview',
    icon: 'home',
    group: 'management',
    roles: ['owner'],
  },
  {
    href: '/company/branches',
    label: 'companyBranches',
    icon: 'register',
    group: 'management',
    roles: ['owner'],
  },
  {
    href: '/company/staff',
    label: 'companyStaff',
    icon: 'patients',
    group: 'management',
    roles: ['owner'],
  },
  {
    href: '/company/settings',
    label: 'companySettings',
    icon: 'settings',
    group: 'management',
    roles: ['owner'],
  },
];

export function navItemsFor(role: Role, items: readonly NavItem[] = NAV_ITEMS) {
  return items.filter((item) => item.roles === 'all' || item.roles.includes(role));
}

type StationStatus = 'waiting' | 'to_pharmacy' | 'to_cashier';

export const ROLE_STATION: Partial<
  Record<
    Role,
    {
      status: StationStatus;
      label: 'doctor' | 'nurse' | 'pharmacist' | 'cashier';
      href: string;
      ownPatientsOnly?: boolean;
    }
  >
> = {
  doctor: {
    status: 'waiting',
    label: 'doctor',
    href: '/queue',
    ownPatientsOnly: true,
  },
  nurse: { status: 'waiting', label: 'nurse', href: '/queue' },
  pharmacist: { status: 'to_pharmacy', label: 'pharmacist', href: '/pharmacy' },
  cashier: { status: 'to_cashier', label: 'cashier', href: '/cashier' },
};

type StripVisit = {
  id: string;
  status: string;
  doctor_id: string;
  skipped_at?: string | null;
};

export function myStationVisits<T extends StripVisit>(visits: readonly T[], role: Role, userId: string) {
  const station = ROLE_STATION[role];

  if (!station) return [];

  return visits.filter(
    (visit) =>
      (visit.status === station.status || (station.status === 'waiting' && visit.status === 'registered')) &&
      !visit.skipped_at &&
      (!station.ownPatientsOnly || visit.doctor_id === userId),
  );
}

export function newArrivals<T extends { id: string }>(previous: ReadonlySet<string> | null, current: readonly T[]) {
  if (!previous) return [];

  return current.filter((visit) => !previous.has(visit.id));
}

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function activeNavHref(pathname: string, items: readonly Pick<NavItem, 'href'>[]) {
  return items.filter((item) => isActivePath(pathname, item.href)).sort((a, b) => b.href.length - a.href.length)[0]
    ?.href;
}

export const TEXT_SIZES = ['normal', 'large', 'xlarge'] as const;

export type TextSize = (typeof TEXT_SIZES)[number];

export const TEXT_SIZE_STORAGE_KEY = 'eClinic:text-size';

export function parseTextSize(value: string | null | undefined): TextSize {
  return value === 'large' || value === 'xlarge' ? value : 'normal';
}
