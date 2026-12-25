import { z } from 'zod';
import { isLocale } from '@/i18n/locales';
import { slugProblem } from '@/lib/tenant';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'tenants.errors.emailRequired')
  .pipe(z.email('tenants.errors.emailInvalid'));

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .superRefine((value, context) => {
    const problem = slugProblem(value);

    if (problem) context.addIssue({ code: 'custom', message: `tenants.errors.slug.${problem}` });
  });

export const signupSchema = z.object({
  full_name: z.string().trim().min(1, 'tenants.errors.nameRequired').max(200, 'tenants.errors.nameTooLong'),
  company_name: z
    .string()
    .trim()
    .min(3, 'tenants.errors.clinicNameRequired')
    .max(200, 'tenants.errors.clinicNameTooLong'),
  branch_name: z
    .string()
    .trim()
    .min(1, 'tenants.errors.branchNameRequired')
    .max(200, 'tenants.errors.branchNameTooLong'),
  slug: slugSchema,
  email,
  password: z.string().min(8, 'tenants.errors.passwordMin').max(72, 'tenants.errors.passwordMax'),
  locale: z
    .string()
    .optional()
    .transform((value) => (isLocale(value) ? value : 'id')),
});

/** Cheap bot checks; a CAPTCHA is the next step at real traffic. */
export const SIGNUP_MIN_FILL_MS = 3000;

export function looksAutomated(trap: { website?: string; startedAt?: number }, now = Date.now()) {
  if (trap.website?.trim()) return true;
  if (typeof trap.startedAt !== 'number' || !Number.isFinite(trap.startedAt)) return true;

  return now - trap.startedAt < SIGNUP_MIN_FILL_MS;
}

export type SignupInput = z.input<typeof signupSchema>;
export type SignupValues = z.output<typeof signupSchema>;

export const siteLoginSchema = z.object({
  email,
  password: z.string().min(1, 'tenants.errors.passwordRequired'),
});

export type SiteLoginInput = z.input<typeof siteLoginSchema>;
export type SiteLoginValues = z.output<typeof siteLoginSchema>;

export type SlugAvailability = { status: 'available' } | { status: 'taken' } | { status: 'invalid'; error: string };

export function signupAuthErrorMessage(error: { code?: string }) {
  if (error.code === 'email_exists' || error.code === 'user_already_exists') return 'tenants.errors.emailTaken';
  if (error.code === 'weak_password') return 'tenants.errors.weakPassword';

  return 'tenants.errors.signupFailed';
}

export function passwordStrength(password: string): 0 | 1 | 2 | 3 {
  if (!password) return 0;
  if (password.length < 8) return 1;

  const mixed = /[a-zA-Z]/.test(password) && /\d/.test(password);

  return mixed || password.length >= 12 ? 3 : 2;
}
