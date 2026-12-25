import { z } from 'zod';
import type { Role } from '@/lib/auth';

/** Several branches: staff choose every time, so a shared computer never opens the wrong queue. */
export function branchAfterSignIn(
  branchIds: readonly string[],
  role: Role,
): { clinicId: string | null; next: '/dashboard' | '/branch' | '/company' } {
  if (branchIds.length === 1) return { clinicId: branchIds[0] ?? null, next: '/dashboard' };

  return { clinicId: null, next: role === 'owner' ? '/company' : '/branch' };
}

const optionalText = (max: number, message: string) =>
  z
    .string()
    .nullish()
    .transform((value) => (value ?? '').trim())
    .refine((value) => value.length <= max, message)
    .transform((value) => value || null);

export const branchCreateSchema = z.object({
  name: z.string().trim().min(1, 'branches.errors.nameRequired').max(200, 'branches.errors.nameTooLong'),
  address: optionalText(500, 'branches.errors.addressTooLong'),
  phone: optionalText(50, 'branches.errors.phoneTooLong'),
});

export const organizationSchema = z.object({
  name: z.string().trim().min(1, 'branches.errors.companyNameRequired').max(200, 'branches.errors.nameTooLong'),
});

export type OrganizationInput = z.input<typeof organizationSchema>;
export type OrganizationValues = z.output<typeof organizationSchema>;

export type BranchCreateInput = z.input<typeof branchCreateSchema>;
export type BranchCreateValues = z.output<typeof branchCreateSchema>;

export function branchErrorMessage(error: { message?: string }) {
  const message = error.message ?? '';

  if (message.includes('not_a_member')) return 'branches.errors.notAMember';
  if (message.includes('last_branch')) return 'branches.errors.lastBranch';
  if (message.includes('owner_in_every_branch')) return 'branches.errors.ownerEverywhere';
  if (message.includes('last_open_branch')) return 'branches.errors.lastOpenBranch';
  if (message.includes('clinics_name_length')) return 'branches.errors.nameTooLong';
  if (message.includes('not_allowed')) return 'errors.noAccessMaster';

  return 'errors.generic';
}
