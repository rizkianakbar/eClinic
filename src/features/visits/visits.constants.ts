import type { Database } from '@/lib/supabase/database.types';

export type VisitStatus = Database['public']['Enums']['visit_status'];

export type PayerType = 'umum' | 'bpjs';

/** Kept free of Zod: the landing page imports this file. */
export const JOURNEY = [
  { status: 'waiting' },
  { status: 'in_exam' },
  { status: 'to_pharmacy' },
  { status: 'to_cashier' },
  { status: 'done' },
] as const satisfies readonly { status: VisitStatus }[];

export type JourneyStatus = (typeof JOURNEY)[number]['status'];
